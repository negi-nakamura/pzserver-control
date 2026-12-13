import "server-only";
import { getServerStatus, runServerAction } from "./agent";
import { getAciStatus, startAciContainer, stopAciContainer } from "./azure-aci";
import { createServerControl } from "./server-control";

export const serverControl = createServerControl({
  azure: process.env.SERVER_PROVIDER === "azure",
  getAci: getAciStatus,
  startAci: startAciContainer,
  stopAci: stopAciContainer,
  getAgent: getServerStatus,
  agentAction: runServerAction,
});