import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { serverControl } from "@/lib/server";
import { apiError, checkOrigin, readJson } from "@/lib/http";
import { commandSchema } from "@/lib/schemas";

export const maxDuration = 180;

export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  try {
    await requireSession();
    checkOrigin(request);
    const { action } = await context.params;
    const parsed = z.enum(["run", "stop", "restart", "command"]).parse(action);
    const body = parsed === "command" ? commandSchema.parse(await readJson(request)) : {};
    return Response.json({ ok: true, data: await serverControl.action(parsed, body) });
  } catch (error) {
    return apiError(error);
  }
}
