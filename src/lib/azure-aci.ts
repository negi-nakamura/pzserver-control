import "server-only";
import { ContainerInstanceManagementClient } from "@azure/arm-containerinstance";
import { DefaultAzureCredential } from "@azure/identity";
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
  client ??= new ContainerInstanceManagementClient(new DefaultAzureCredential(), subscription, {
    retryOptions: { maxRetries: 0 },
  });
  return { groups: client.containerGroups, resourceGroup, name };
}

function azureError(error: unknown): never {
  if (error instanceof HttpError) throw error;
  if (error && typeof error === "object" && "statusCode" in error && error.statusCode === 404) {
    throw new HttpError("ACI group was not found. Check the Azure subscription, resource group, and name.", 404);
  }
  throw new HttpError("Azure request failed. Check credentials, permissions, and container events.", 502);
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