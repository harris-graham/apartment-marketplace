import { headers } from "next/headers";

import type { Role } from "@/modules/officer/schema";
import { auth } from "@/shared/auth/server";

export class UnauthorizedError extends Error {
  readonly code = "UNAUTHORIZED";
  constructor() {
    super("UNAUTHORIZED");
  }
}

export class ForbiddenError extends Error {
  readonly code = "FORBIDDEN";
  constructor() {
    super("FORBIDDEN");
  }
}

export type Actor = { id: string; name: string; email: string; role: Role };

/** Current officer from the session cookie, or null. */
export async function getActor(): Promise<Actor | null> {
  // Read the request headers first: it opts the page out of static prerendering before auth() needs the env.
  const requestHeaders = await headers();
  const session = await auth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { id, name, email } = session.user;
  const role: Role = (session.user as { role?: string }).role === "ADMIN" ? "ADMIN" : "AGENT";
  return { id, name, email, role };
}

export async function requireActor(): Promise<Actor> {
  const actor = await getActor();
  if (!actor) throw new UnauthorizedError();
  return actor;
}

/** Throws unless the signed-in officer has one of the given roles. */
export async function requireRole(...roles: Role[]): Promise<Actor> {
  const actor = await requireActor();
  if (!roles.includes(actor.role)) throw new ForbiddenError();
  return actor;
}
