import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { HttpError } from "./http";

export const sessionCookie = "pz-session";

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
  maxAge: 60 * 60 * 12,
};

function sessionKey() {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) throw new HttpError("Login is not configured.", 503);
  
  return new TextEncoder().encode(secret);
}

function equal(value: string, expected: string) {
  const hash = (text: string) => createHash("sha256").update(text).digest();
  
  return timingSafeEqual(hash(value), hash(expected));
}

export function validCredentials(username: string, password: string) {
  if (!process.env.AUTH_USERNAME || !process.env.AUTH_PASSWORD) {
    throw new HttpError("Login is not configured.", 503);
  }
  
  const userMatches = equal(username, process.env.AUTH_USERNAME);
  
  const passwordMatches = equal(password, process.env.AUTH_PASSWORD);
  
  return userMatches && passwordMatches;
}

export async function createSession(username: string) {
  return new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setSubject(username).setIssuedAt().setExpirationTime("12h")
    .sign(sessionKey());
}

export async function getSession() {
  const token = (await cookies()).get(sessionCookie)?.value;

  if (!token) return null;
  
  try {
    const { payload } = await jwtVerify(token, sessionKey(), { algorithms: ["HS256"] });
    return payload.sub === process.env.AUTH_USERNAME ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function requireSession() {
  if (!await getSession()) throw new HttpError("Your session expired. Sign in again.", 401);
}
