import assert from "node:assert/strict";
import { test } from "node:test";
import { createServerControl } from "../src/lib/server-control";
import { HttpError } from "../src/lib/http";
import { statusSchema } from "../src/lib/schemas";

function setup(azure = true) {
  const calls: string[] = [];
  const aci = { state: "Running", provisioningState: "Succeeded", ip: "192.0.2.1", fqdn: "example.invalid" };
  const agent = statusSchema.parse({
    state: "running", pid: 123, startedAt: new Date().toISOString(),
    lastExitCode: null, lastExitSignal: null, lastError: null,
    busy: false, shuttingDown: false, logs: ["ready"],
  });
  const connection = {
    azure,
    getAci: async () => { calls.push("aci-status"); return aci; },
    startAci: async () => { calls.push("aci-start"); },
    stopAci: async () => { calls.push("aci-stop"); },
    getAgent: async () => { calls.push("agent-status"); return agent; },
    agentAction: async (action: string) => {
      calls.push("agent-" + action);
      if (action === "stop") { agent.state = "stopped"; agent.pid = null; }
      return { graceful: true };
    },
  };
  return { calls, aci, agent, connection, control: createServerControl(connection) };
}

test("local mode uses only the agent", async () => {
  const { control, calls } = setup(false);
  await control.status();
  await control.action("run", {});
  await control.action("stop", {});
  assert.deepEqual(calls, ["agent-status", "agent-run", "agent-stop"]);
});

test("stopped ACI returns a usable empty status without contacting the agent", async () => {
  const { control, aci, calls } = setup();
  aci.state = "Stopped";
  const status = await control.status();
  assert.equal(status.state, "stopped");
  assert.equal(status.agentReachable, false);
  assert.equal(status.resources, null);
  assert.deepEqual(status.logs, []);
  assert.deepEqual(calls, ["aci-status"]);
});

test("booting ACI does not contact the agent; running ACI merges agent status", async () => {
  const { control, aci, calls } = setup();
  aci.state = "Pending";
  assert.equal((await control.status()).state, "starting");
  assert.deepEqual(calls, ["aci-status"]);
  aci.state = "Running";
  const status = await control.status();
  assert.equal(status.state, "running");
  assert.equal(status.agentReachable, true);
  assert.equal(status.aci?.fqdn, "example.invalid");
});

test("unreachable boot agent does not hide ACI state; authentication errors surface", async () => {
  const { connection } = setup();
  connection.getAgent = async () => { throw new HttpError("Offline", 503); };
  const status = await createServerControl(connection).status();
  assert.equal(status.aci?.state, "Running");
  assert.equal(status.agentReachable, false);
  connection.getAgent = async () => { throw new HttpError("Wrong token", 502); };
  await assert.rejects(createServerControl(connection).status(), { status: 502 });
});

test("Run starts stopped ACI without waiting for game readiness", async () => {
  const { control, aci, calls } = setup();
  aci.state = "Stopped";
  assert.match((await control.action("run", {})).message!, /start requested/);
  assert.deepEqual(calls, ["aci-status", "aci-start"]);
});

test("Run can start a stopped game inside running ACI and rejects a busy agent", async () => {
  const { control, agent, calls } = setup();
  agent.state = "stopped";
  agent.pid = null;
  await control.action("run", {});
  assert.deepEqual(calls, ["aci-status", "agent-status", "agent-run"]);
  agent.busy = true;
  await assert.rejects(control.action("run", {}), { status: 409 });
});

test("Stop saves and confirms the game stopped before stopping ACI", async () => {
  const { control, calls } = setup();
  const result = await control.action("stop", {});
  assert.equal(result.graceful, true);
  assert.deepEqual(calls, ["aci-status", "agent-stop", "agent-status", "aci-stop"]);
});

test("Stop deallocates unreachable ACI and reports an unconfirmed save", async () => {
  const { connection, calls } = setup();
  connection.agentAction = async () => { throw new HttpError("Offline", 503); };
  const result = await createServerControl(connection).action("stop", {});
  assert.equal(result.graceful, false);
  assert.deepEqual(calls, ["aci-status", "aci-stop"]);
});

test("Stop during boot works; already stopped ACI is idempotent", async () => {
  const { control, calls, aci } = setup();
  aci.state = "Pending";
  await control.action("stop", {});
  assert.deepEqual(calls, ["aci-status", "aci-stop"]);
  calls.length = 0;
  aci.state = "Stopped";
  await control.action("stop", {});
  assert.deepEqual(calls, ["aci-status"]);
});

test("commands/restart require running ACI and stay agent operations", async () => {
  const { control, aci, calls } = setup();
  aci.state = "Stopped";
  await assert.rejects(control.action("restart", {}), { status: 409 });
  await assert.rejects(control.action("command", { command: "save" }), { status: 409 });
  aci.state = "Running";
  await control.action("restart", {});
  await control.action("command", { command: "save" });
  assert.deepEqual(calls.slice(-4), ["aci-status", "agent-restart", "aci-status", "agent-command"]);
});