import { HttpError } from "./http";
import type { AciStatus } from "./azure-aci";
import type { ServerAction, ServerStatus } from "./schemas";

type ActionResult = { graceful?: boolean; message?: string };
type Connections = {
  azure: boolean;
  getAci: () => Promise<AciStatus>;
  startAci: () => Promise<void>;
  stopAci: () => Promise<unknown>;
  getAgent: () => Promise<ServerStatus>;
  agentAction: (action: ServerAction, body: object) => Promise<ActionResult>;
};

function containerStatus(aci: AciStatus): ServerStatus {
  const stopped = aci.state === "Stopped" || aci.state === "Succeeded" || aci.state === "Failed";
  return {
    state: stopped ? "stopped" : "starting",
    pid: null, startedAt: null, lastExitCode: null, lastExitSignal: null,
    lastError: null, busy: false, shuttingDown: false, idleShutdown: false,
    resources: null, logs: [], provider: "azure", aci, agentReachable: false,
  };
}

// Keep Azure lifecycle decisions separate from the agent HTTP client.
export function createServerControl(connection: Connections) {
  return {
    async status(): Promise<ServerStatus> {
      if (!connection.azure) return connection.getAgent();
      const aci = await connection.getAci();
      if (aci.state !== "Running") return containerStatus(aci);
      try {
        return { ...await connection.getAgent(), provider: "azure", aci, agentReachable: true };
      } catch (error) {
        if (!(error instanceof HttpError) || error.status !== 503) throw error;
        return { ...containerStatus(aci), lastError: "Container is running; the agent is not reachable yet." };
      }
    },

    async action(action: ServerAction, body: object): Promise<ActionResult> {
      if (!connection.azure) return connection.agentAction(action, body);
      const aci = await connection.getAci();

      if (action === "run") {
        if (["Stopped", "Succeeded", "Failed"].includes(aci.state)) {
          await connection.startAci();
          return { message: "Container start requested. Refresh to check progress." };
        }
        if (aci.state !== "Running") {
          throw new HttpError("Container is starting. Refresh to check progress.", 409);
        }
        const agent = await connection.getAgent();
        if (agent.busy || agent.shuttingDown) throw new HttpError("Agent is busy. Try again shortly.", 409);
        if (agent.state !== "stopped") return { message: "Game server is already active." };
        return connection.agentAction("run", body);
      }

      if (action === "stop") {
        if (["Stopped", "Succeeded", "Failed"].includes(aci.state)) {
          return { graceful: true, message: "Container is already stopped." };
        }
        let graceful = false;
        if (aci.state === "Running") {
          try {
            const result = await connection.agentAction("stop", {});
            const agent = await connection.getAgent();
            graceful = agent.state === "stopped" && result.graceful !== false;
          } catch {
            // Explicit Stop still deallocates ACI if the agent cannot be reached.
          }
        }
        await connection.stopAci();
        return {
          graceful,
          message: graceful ? "Game saved; container stop requested." :
            "Container stop requested. A graceful game save could not be confirmed.",
        };
      }

      if (aci.state !== "Running") throw new HttpError("Start the container first.", 409);
      return connection.agentAction(action, body);
    },
  };
}