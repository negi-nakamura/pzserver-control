import "server-only";
import { HttpError } from "./http";
import { statusSchema, type ServerAction } from "./schemas";

async function requestAgent(path: string, body?: object) {
  const baseUrl = process.env.AGENT_BASE_URL;
  const token = process.env.AGENT_TOKEN;

  if (!baseUrl || !token) throw new HttpError("Set AGENT_BASE_URL and AGENT_TOKEN to connect.", 503);

  const url = new URL(path, baseUrl);
  const local = process.env.SERVER_PROVIDER !== "azure" &&
    ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new HttpError("Use HTTPS for the remote agent connection.", 503);
  }

  let response: Response;
  
  try {
    response = await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      headers: { "x-agent-token": token, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(path === "/status" ? 3000 : 120000),
    });
  } catch {
    throw new HttpError("Agent is unreachable. Check the container and agent connection.", 503);
  }

  const result = await response.json();
  
  if (!response.ok) {
    throw new HttpError(
      response.status === 401 ? "Agent authentication failed. Check AGENT_TOKEN." : result.error || "Agent request failed.",
      response.status === 401 ? 502 : response.status,
    );
  }
  
  return result.data;
}

export async function getServerStatus() {
  return statusSchema.parse(await requestAgent("/status"));
}

export async function runServerAction(action: ServerAction, body: object) {
  return requestAgent(action === "run" ? "/start" : "/" + action, body);
}
