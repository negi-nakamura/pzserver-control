# Vercel + existing Azure Container Instance

The dashboard layout and manual refresh are unchanged. Local mode still calls
only the local agent. Azure mode manages an existing ACI group; it never creates,
deletes, or wipes one.

## Behavior

- Run starts a stopped ACI group and returns after Azure accepts the request.
  The agent must have AUTO_START=true. Game startup can take 15–20 minutes.
  Refresh manually to check progress. If ACI is already running but PZ is stopped,
  Run starts PZ through the agent instead.
- Stop asks PZ to save and exit, then stops ACI. If the agent is unreachable or
  shutdown times out, ACI is still stopped and the dashboard reports that a
  graceful save could not be confirmed.
- Restart saves and restarts PZ inside the running container. It does not wipe saves.
- Status reads ACI first, so stopped ACI can be displayed without contacting an
  offline agent. A running container with an unreachable agent is shown separately.
- Idle shutdown uses the existing token-authenticated /api/agent/idle callback.
  The agent's session and stopped-from-idle flag must match before ACI is stopped.
- Browser actions still require login and same-origin requests. Azure credentials
  and the agent token stay server-side; never prefix them with NEXT_PUBLIC_.

## 1. Connect the agent over HTTPS

The current ACI deployment exposes only UDP game ports. The website cannot reach
port 3001 yet. Before enabling Azure mode, configure a trusted HTTPS endpoint for
the agent (for example Caddy in the same container group, with persistent certificate
storage), and route it to localhost:3001. Expose HTTPS rather than raw agent HTTP.
The hostname and deployment changes depend on the chosen domain/TLS setup.

AGENT_BASE_URL must be that HTTPS endpoint, not localhost and not the game UDP port.
The application refuses remote plaintext HTTP and redirects so the token is not
forwarded to a different endpoint. The dashboard does not automatically update DNS
records if ACI's IP changes; use a hostname whose DNS remains correct after restart.

## 2. Website identity

For local Azure development, the existing az login can be used by DefaultAzureCredential.
Vercel needs its own identity. This command creates credentials scoped to this ACI
resource (run only when ready to create the website identity):

```powershell
$aciScope = az container show -g zomboid_storage -n pzserver --query id -o tsv
az ad sp create-for-rbac --name pzserver-control --role "Azure Container Instances Contributor Role" --scopes $aciScope
```

The command returns a secret. Store it privately and don't commit or paste it in chat.
Map appId to AZURE_CLIENT_ID, password to AZURE_CLIENT_SECRET, and tenant to
AZURE_TENANT_ID. This built-in role can manage that container group; a custom role
can narrow permissions to read, start/action, and stop/action if desired.

## 3. Deploy the website

Deploy only the pzserver-control folder, separately from the game image. Vercel
supports a Git import or CLI deployment. Choose Next.js and Node.js 24.

Configure these server-side Vercel environment variables:

```dotenv
AUTH_USERNAME=<your dashboard username>
AUTH_PASSWORD=<your dashboard password>
AUTH_SECRET=<random secret of at least 32 characters>
SERVER_NAME=zomboid_world
SERVER_PROVIDER=azure
AZURE_SUBSCRIPTION_ID=<subscription ID>
AZURE_RESOURCE_GROUP=zomboid_storage
AZURE_ACI_NAME=pzserver
AZURE_TENANT_ID=<tenant>
AZURE_CLIENT_ID=<application ID>
AZURE_CLIENT_SECRET=<application secret>
AGENT_BASE_URL=https://<your reachable agent hostname>
AGENT_TOKEN=<same token as ACI>
IDLE_CALLBACK_TOKEN=<same callback token as ACI>
AZURE_IDLE_SHUTDOWN=false
```

Redeploy after changing Vercel environment variables. Keep Azure idle shutdown
disabled until the agent endpoint and callback URL have both been tested.

## 4. Enable the idle callback

Set these ACI agent variables after the production website URL exists:

```dotenv
IDLE_CALLBACK_URL=https://<production website>/api/agent/idle
IDLE_CALLBACK_TOKEN=<same random callback secret as Vercel, at least 32 characters>
```

On Vercel set AZURE_IDLE_SHUTDOWN=true and redeploy. Make sure Vercel deployment
protection does not require interactive authentication for this callback: it uses
its own x-idle-token header, not a browser login. Do not use a preview deployment URL.
An idle shutdown now saves/exits PZ and calls the website even with no browser open.
If callback delivery ultimately fails, the agent logs it and ACI may remain billable.

## Checks

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run test:smoke
```

Unit tests use fake Azure/agent connections. Smoke tests force local mode and a
fake agent. These checks never start or stop real Azure compute. A live Azure
lifecycle test is still needed after HTTPS and deployment credentials are configured.