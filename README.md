# pzserver-control

Private, dark-only Next.js dashboard for the local Project Zomboid container agent.

## Start

1. Configure .env.local using .env.example. Local credentials are in .env.local.
2. Start the existing PZ container: docker compose up -d from C:\\pzserver-linux.
3. Run npm run dev from this project.
4. Open http://localhost:3000 and sign in.

The initial page is login. There is no registration or database.

## Configuration

- AUTH_USERNAME / AUTH_PASSWORD: the single administrator.
- AUTH_SECRET: random signing secret, at least 32 characters.
- AGENT_BASE_URL: http://127.0.0.1:3001 for local development.
- AGENT_TOKEN: the token configured in the agent.
- SERVER_NAME: display name (zomboid_world).

Stop saves and stops the game, leaving the agent and Docker container running.
Run requires the agent to already be reachable. The website cannot start local Docker itself.

## Structure

- src/app: pages and protected API route handlers.
- src/components/dashboard: status, controls, commands, and logs.
- src/components/ui: shadcn/ui components.
- src/hooks/use-server.ts: manual status refresh and mutations.
- src/lib/agent.ts: the local agent connection; extend here for ACI later.
- src/lib/auth.ts: signed, HTTP-only administrator session.
- src/lib/schemas.ts: Zod input validation and shared types.

## Checks

npm run lint
npm run build

## Vercel later

Configure the same server-side environment variables in Vercel. Its AGENT_BASE_URL must
be a reachable HTTPS agent address; localhost on Vercel is not your computer.
ACI integration is not implemented in this version.

## Process resources

The existing status response includes game-process RSS memory, CPU usage, and uptime.
CPU is measured per core: 100% means one fully used core; multi-core usage can exceed 100%.
These are process metrics, not Java heap or total container usage.
Values update on initial load and manual Refresh; missing/unavailable metrics show a dash.
Older agents remain compatible.

After changing the container agent, rebuild from C:\pzserver-linux:
docker compose up -d --build

The recreation restarts the container; keep the existing persistent save mount.
