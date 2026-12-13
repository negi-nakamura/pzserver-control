import { requireSession } from "@/lib/auth";
import { serverControl } from "@/lib/server";
import { apiError } from "@/lib/http";

export async function GET() {
  try {
    await requireSession();
    return Response.json({ ok: true, data: await serverControl.status() }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return apiError(error);
  }
}
