// Signiertes Session-Token für den Admin (JWT, HS256).

import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "termin_admin";
export const SESSION_DAYS = 30;

const DEV_SECRET = "nur-fuer-lokale-entwicklung-bitte-in-.env-setzen!!";

/** Online (Produktion) muss SESSION_SECRET mit mind. 32 Zeichen gesetzt sein. */
export function isSessionSecretConfigured(): boolean {
  const secret = process.env.SESSION_SECRET;
  return process.env.NODE_ENV !== "production" || Boolean(secret && secret.length >= 32);
}

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < 32) {
      throw new Error("SESSION_SECRET fehlt oder ist kürzer als 32 Zeichen.");
    }
    return new TextEncoder().encode(secret);
  }
  return new TextEncoder().encode(secret && secret.length >= 32 ? secret : DEV_SECRET);
}

export async function signSession(): Promise<string> {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload.role === "admin";
  } catch {
    return false;
  }
}
