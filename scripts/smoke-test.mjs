import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

const token = "smoke-agent-token";
const calls = [];
let rejectAgent = false;
const status = {
  state: "stopped", pid: null, startedAt: null, lastExitCode: null,
  lastExitSignal: null, lastError: null, busy: false, shuttingDown: false, logs: [],
};
const agent = createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  if (req.headers["x-agent-token"] !== token || rejectAgent) {
    res.writeHead(401).end(JSON.stringify({ ok: false, error: "Unauthorized" }));
    return;
  }
  let text = "";
  for await (const part of req) text += part;
  const body = text ? JSON.parse(text) : {};
  calls.push({ path: req.url, body });
  if (req.url === "/start" || req.url === "/restart") status.state = "running";
  if (req.url === "/stop") status.state = "stopped";
  res.end(JSON.stringify({ ok: true, data: req.url === "/status" ? status : { accepted: true } }));
});
agent.listen(0, "127.0.0.1");
await once(agent, "listening");
const agentPort = agent.address().port;
const reservation = createServer();
reservation.listen(0, "127.0.0.1");
await once(reservation, "listening");
const port = reservation.address().port;
await new Promise(resolve => reservation.close(resolve));
const base = "http://127.0.0.1:" + port;
const web = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  env: { ...process.env, AUTH_USERNAME: "smoke-admin", AUTH_PASSWORD: "smoke-password",
    AUTH_SECRET: "smoke-secret-at-least-thirty-two-characters", SERVER_PROVIDER: "local",
    AGENT_BASE_URL: "http://127.0.0.1:" + agentPort, AGENT_TOKEN: token,
    IDLE_CALLBACK_TOKEN: "smoke-idle-token-at-least-32-characters", AZURE_IDLE_SHUTDOWN: "false" },
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
web.stdout.on("data", chunk => { output += chunk; });
web.stderr.on("data", chunk => { output += chunk; });

async function request(path, { method = "GET", body, cookie, origin = base, headers = {} } = {}) {
  return fetch(base + path, {
    method, redirect: "manual",
    headers: { ...(origin ? { Origin: origin } : {}), "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function expectLoginRedirect(path) {
  const response = await request(path);
  if (response.status === 307) {
    assert.equal(response.headers.get("location"), "/login");
  } else {
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.ok(html.includes("NEXT_REDIRECT;replace;/login;307;") || /<meta[^>]*http-equiv="refresh"[^>]*content="[01];url=\/login"/.test(html), "Login redirect was not returned");
  }
}

try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    try { if ((await request("/login")).status === 200) { ready = true; break; } } catch {}
    if (web.exitCode !== null) throw new Error("Next.js exited: " + output);
    await delay(100);
  }
  assert.ok(ready, "Next.js did not start");
  await expectLoginRedirect("/");
  await expectLoginRedirect("/dashboard");
  assert.equal((await request("/api/server/status")).status, 401);
  assert.equal((await request("/api/server/run", { method: "POST", body: {} })).status, 401);
  assert.equal((await request("/api/auth/login", { method: "POST", origin: "https://other.example", body: {} })).status, 403);
  assert.equal((await request("/api/auth/login", { method: "POST", body: {} })).status, 400);
  assert.equal((await request("/api/auth/login", { method: "POST", body: { username: "smoke-admin", password: "wrong" } })).status, 401);
  const callback = (body, secret = "smoke-idle-token-at-least-32-characters") =>
    request("/api/agent/idle", { method: "POST", origin: null, body, headers: { "x-idle-token": secret } });
  const idleEvent = { reason: "idle", startedAt: new Date().toISOString() };
  const beforeUnauthorized = calls.length;
  assert.equal((await callback(idleEvent, "wrong-token")).status, 401);
  assert.equal(calls.length, beforeUnauthorized);
  assert.equal((await callback({ reason: "wrong" })).status, 400);
  assert.equal((await callback(idleEvent)).status, 409);
  Object.assign(status, { state: "stopped", pid: null, idleShutdown: true, startedAt: idleEvent.startedAt });
  const idleResponse = await callback(idleEvent);
  assert.equal(idleResponse.status, 200);
  assert.equal((await idleResponse.json()).data.containerStopped, false);
  assert.equal((await callback({ ...idleEvent, startedAt: "2020-01-01T00:00:00.000Z" })).status, 409);
  status.state = "running";
  assert.equal((await callback(idleEvent)).status, 409);
  Object.assign(status, { state: "stopped", idleShutdown: false, startedAt: null });
  const login = await request("/api/auth/login", { method: "POST", body: { username: "smoke-admin", password: "smoke-password" } });
  assert.equal(login.status, 200);
  const setCookie = login.headers.get("set-cookie");
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=strict/i);
  const cookie = setCookie.split(";")[0];
  assert.equal((await request("/dashboard", { cookie })).status, 200);
  assert.equal((await request("/api/server/status", { cookie })).status, 200);
  assert.equal((await request("/api/server/status", { cookie: "pz-session=tampered" })).status, 401);
  const count = calls.length;
  assert.equal((await request("/api/server/command", { method: "POST", cookie, body: { command: "save\nquit" } })).status, 400);
  assert.equal(calls.length, count);
  assert.equal((await request("/api/server/run", { method: "POST", cookie, body: {}, origin: "https://other.example" })).status, 403);

  for (const action of ["run", "stop", "restart"]) {
    assert.equal((await request("/api/server/" + action, { method: "POST", cookie, body: {} })).status, 200);
    assert.equal(calls.at(-1).path, action === "run" ? "/start" : "/" + action);
  }
  for (const command of ["save", "players", 'servermsg "Hello"']) {
    assert.equal((await request("/api/server/command", { method: "POST", cookie, body: { command } })).status, 200);
    assert.deepEqual(calls.at(-1), { path: "/command", body: { command } });
  }
  status.resources = { memoryBytes: 1610612736, cpuPercent: 125.5, uptimeMs: 90000, sampledAt: new Date().toISOString() };
  const statsResponse = await request("/api/server/status", { cookie });
  assert.equal(statsResponse.status, 200);
  assert.deepEqual((await statsResponse.json()).data.resources, status.resources);
  status.resources = null;
  assert.equal((await (await request("/api/server/status", { cookie })).json()).data.resources, null);
  delete status.resources;
  assert.equal((await (await request("/api/server/status", { cookie })).json()).data.resources, null);
  status.resources = { memoryBytes: -1 };
  assert.equal((await request("/api/server/status", { cookie })).status, 400);
  delete status.resources;
  rejectAgent = true;
  assert.equal((await request("/api/server/status", { cookie })).status, 502);
  agent.closeAllConnections();
  await new Promise(resolve => agent.close(resolve));
  assert.equal((await request("/api/server/status", { cookie })).status, 503);
  const logout = await request("/api/auth/logout", { method: "POST", cookie });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("set-cookie"), /Max-Age=0|Expires=Thu, 01 Jan 1970/i);
  console.log("PASS: idle callback authentication, state/session checks, local mode, login, session, protected routes, origin checks, Zod validation, all local-agent actions, upstream errors, offline state, logout.");
} finally {
  agent.closeAllConnections();
  agent.close();
  web.kill();
  if (web.exitCode === null) await once(web, "exit");
}
