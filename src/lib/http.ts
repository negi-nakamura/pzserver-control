import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export function checkOrigin(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin || new URL(origin).host !== request.headers.get("host")) {
    throw new HttpError("Request origin is not allowed.", 403);
  }
}

export async function readJson(request: Request) {
  const text = await request.text();
  
  if (text.length > 4096) throw new HttpError("Request is too large.", 413);
  
  return JSON.parse(text);
}

export function apiError(error: unknown) {
  const status = error instanceof HttpError ? error.status
    : error instanceof ZodError || error instanceof SyntaxError ? 400 : 500;
  
    const message = error instanceof HttpError ? error.message
    : status === 400 ? "Check the submitted fields and try again."
    : "Something went wrong. Please try again.";
  
    return Response.json({ ok: false, error: message }, { status });
}
