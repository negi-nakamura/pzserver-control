import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getServerStatus } from "@/lib/agent";
import { stopIdleContainer } from "@/lib/azure-aci";
import { apiError, HttpError, readJson } from "@/lib/http";

export const maxDuration = 30;

const callbackSchema = z.object({
  reason: z.literal("idle"),
  startedAt: z.string().datetime(),
});

export async function POST(request: Request) {
  try {
    const expected = process.env.IDLE_CALLBACK_TOKEN;
    if (!expected || expected.length < 32) {
      throw new HttpError("Idle callback is not configured.", 503);
    }
    const received = Buffer.from(request.headers.get("x-idle-token") || "");
    const secret = Buffer.from(expected);
    if (received.length !== secret.length || !timingSafeEqual(received, secret)) {
      throw new HttpError("Unauthorized.", 401);
    }

    // Server-to-server authentication replaces browser session/origin checks here.
    const body = callbackSchema.parse(await readJson(request));
    const status = await getServerStatus();
    if (status.state !== "stopped" || status.pid !== null ||
        !status.idleShutdown || status.startedAt !== body.startedAt) {
      throw new HttpError("Agent has not confirmed idle shutdown for this game session.", 409);
    }

    return Response.json({ ok: true, data: await stopIdleContainer() }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiError(error);
  }
}