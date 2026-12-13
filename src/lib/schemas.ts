import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

export const commandSchema = z.object({
  command: z.string().max(500).regex(/^[^\r\n\0]*$/).trim().pipe(
    z.union([z.enum(["save", "players"]), z.string().regex(/^servermsg "[^"\\\r\n]{1,400}"$/)]),
  ),
});

export const resourceSchema = z.object({
  memoryBytes: z.number().finite().nonnegative(),
  cpuPercent: z.number().finite().nonnegative(),
  uptimeMs: z.number().finite().nonnegative(),
  sampledAt: z.string().datetime(),
});

export const statusSchema = z.object({
  provider: z.enum(["local", "azure"]).optional(),
  aci: z.object({
    state: z.string(),
    provisioningState: z.string().nullable(),
    ip: z.string().nullable(),
    fqdn: z.string().nullable(),
  }).optional(),
  agentReachable: z.boolean().optional(),
  resources: resourceSchema.nullable().optional().default(null),
  state: z.enum(["stopped", "starting", "running", "stopping"]),
  pid: z.number().nullable(),
  startedAt: z.string().nullable(),
  lastExitCode: z.number().nullable(),
  lastExitSignal: z.string().nullable(),
  lastError: z.string().nullable(),
  busy: z.boolean(),
  shuttingDown: z.boolean(),
  idleShutdown: z.boolean().optional().default(false),
  logs: z.array(z.string()),
});

export type ServerStatus = z.infer<typeof statusSchema>;
export type ServerAction = "run" | "stop" | "restart" | "command";
