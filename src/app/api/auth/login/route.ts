import { cookies } from "next/headers";
import { createSession, validCredentials, sessionCookie, cookieOptions } from "@/lib/auth";
import { apiError, checkOrigin, HttpError, readJson } from "@/lib/http";
import { loginSchema } from "@/lib/schemas";

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const { username, password } = loginSchema.parse(await readJson(request));
    if (!validCredentials(username, password)) throw new HttpError("Username or password is incorrect.", 401);
    (await cookies()).set(sessionCookie, await createSession(username), cookieOptions);
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
