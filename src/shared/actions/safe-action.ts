import type { z } from "zod";

import type { Actor } from "@/shared/auth/guard";
import { requireRole } from "@/shared/auth/guard";
import type { Role } from "@/modules/officer/schema";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: "UNAUTHORIZED" | "FORBIDDEN" | "INVALID" | "CONFLICT" | "INTERNAL"; message?: string; fieldErrors?: Record<string, string[]> };

/** Domain error a service throws to report a business-rule violation. */
export class ConflictError extends Error {}

type Options<S extends z.ZodType, T> = {
  roles: Role[];
  schema: S;
  handler: (input: z.infer<S>, actor: Actor) => Promise<T>;
};

/**
 * Builds a server action: role check -> Zod validation -> handler.
 * Every server action in the app goes through this, so none can skip auth or validation.
 */
export function createAction<S extends z.ZodType, T>({ roles, schema, handler }: Options<S, T>) {
  return async (raw: unknown): Promise<ActionResult<T>> => {
    try {
      const actor = await requireRole(...roles);
      const parsed = schema.safeParse(raw);
      if (!parsed.success) {
        return { ok: false, error: "INVALID", fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
      }
      return { ok: true, data: await handler(parsed.data, actor) };
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      if (code === "UNAUTHORIZED") return { ok: false, error: "UNAUTHORIZED" };
      if (code === "FORBIDDEN") return { ok: false, error: "FORBIDDEN" };
      if (error instanceof ConflictError) return { ok: false, error: "CONFLICT", message: error.message };
      console.error(error);
      return { ok: false, error: "INTERNAL" };
    }
  };
}
