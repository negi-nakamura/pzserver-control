import "server-only";
import { ContainerInstanceManagementClient } from "@azure/arm-containerinstance";
import { ClientSecretCredential, DefaultAzureCredential } from "@azure/identity";
import { HttpError } from "./http";

export type AciStatus = {
  state: string;
  provisioningState: string | null;
  ip: string | null;
  fqdn: string | null;
};

let client: ContainerInstanceManagementClient | undefined;

function connection() {
  const subscription = process.env.AZURE_SUBSCRIPTION_ID;
  const resourceGroup = process.env.AZURE_RESOURCE_GROUP;
  const name = process.env.AZURE_ACI_NAME;
  if (!subscription || !resourceGroup || !name) {
    throw new HttpError("Set AZURE_SUBSCRIPTION_ID, AZURE_RESOURCE_GROUP, and AZURE_ACI_NAME.", 503);
  }
  const tenant = process.env.AZURE_TENANT_ID;
  const clientId = process.env.AZURE_CLIENT_ID;
  const secret = process.env.AZURE_CLIENT_SECRET;
  if (process.env.VERCEL && (!tenant || !clientId || !secret)) {
    throw new HttpError("Set AZURE_TENANT_ID, AZURE_CLIENT_ID, and AZURE_CLIENT_SECRET in Vercel, then redeploy.", 503);
  }
  const credential = tenant && clientId && secret
    ? new ClientSecretCredential(tenant, clientId, secret)
    : new DefaultAzureCredential();
  client ??= new ContainerInstanceManagementClient(credential, subscription, {
    retryOptions: { maxRetries: 0 },
  });
  return { groups: client.containerGroups, resourceGroup, name };
}

function azureError(error: unknown): never {
  if (error instanceof HttpError) throw error;
  const details = error as { name?: string; code?: string; statusCode?: number };
  let message = error instanceof Error ? error.message : "Unknown error";
  for (const secret of [process.env.AZURE_CLIENT_SECRET, process.env.AGENT_TOKEN,
    process.env.IDLE_CALLBACK_TOKEN, process.env.AUTH_SECRET, process.env.AUTH_PASSWORD]) {
    if (secret) message = message.replaceAll(secret, "[redacted]");
  }
  message = message.replace(/Bearer\s+\S+/gi, "Bearer [redacted]");
  // Never log the SDK request, headers, credential values, or response body.
  console.error("Azure operation failed", {
    name: details?.name, code: details?.code, statusCode: details?.statusCode,
    message: message.split("\n")[0].slice(0, 400),
  });
  if (details?.statusCode === 404) {
    throw new HttpError("ACI group was not found. Check the Azure subscription, resource group, and name.", 404);
  }
  if (details?.statusCode === 403) {
    throw new HttpError("Website identity cannot access ACI. Check its role assignment on this container group.", 502);
  }
  if (details?.statusCode === 401 || details?.name === "AuthenticationError") {
    throw new HttpError("Azure authentication failed. Check the Vercel client ID, tenant ID, and client secret, then redeploy.", 502);
  }
  if (details?.name === "AbortError" || details?.name === "TimeoutError") {
    throw new HttpError("Azure request timed out. Refresh to try again.", 504);
  }
  throw new HttpError("Azure request failed. Check the Vercel function logs for the error code.", 502);
}

export async function getAciStatus(): Promise<AciStatus> {
  try {
    const { groups, resourceGroup, name } = connection();
    const group = await groups.get(resourceGroup, name, { abortSignal: AbortSignal.timeout(8000) });
    return {
      state: group.instanceView?.state || "Pending",
      provisioningState: group.provisioningState ?? null,
      ip: group.ipAddress?.ip ?? null,
      fqdn: group.ipAddress?.fqdn ?? null,
    };
  } catch (error) {
    return azureError(error);
  }
}

export async function startAciContainer() {
  try {
    const { groups, resourceGroup, name } = connection();
    // Submit the start operation; the dashboard checks progress on manual refresh.
    await groups.start(resourceGroup, name, { abortSignal: AbortSignal.timeout(15_000) }).submitted();
  } catch (error) {
    azureError(error);
  }
}

export async function stopAciContainer() {
  try {
    const { groups, resourceGroup, name } = connection();
    await groups.stop(resourceGroup, name, { abortSignal: AbortSignal.timeout(15_000) });
  } catch (error) {
    azureError(error);
  }
  return { containerStopped: true };
}

export async function stopIdleContainer() {
  if (process.env.AZURE_IDLE_SHUTDOWN !== "true") {
    return { containerStopped: false, reason: "Azure idle shutdown is disabled" };
  }
  return stopAciContainer();
}