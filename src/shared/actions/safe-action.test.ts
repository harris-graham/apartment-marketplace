import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/shared/auth/server", () => ({ auth: () => ({ api: { getSession } }) }));

import { ConflictError, createAction } from "./safe-action";

const signedInAs = (role: "ADMIN" | "AGENT") =>
  getSession.mockResolvedValue({ user: { id: "u1", name: "A", email: "a@b.c", role } });

const action = createAction({
  roles: ["ADMIN"],
  schema: z.object({ n: z.number() }),
  handler: async ({ n }, actor) => `${actor.id}:${n * 2}`,
});

describe("createAction", () => {
  beforeEach(() => getSession.mockReset());

  it("returns UNAUTHORIZED when signed out", async () => {
    getSession.mockResolvedValue(null);
    expect(await action({ n: 1 })).toEqual({ ok: false, error: "UNAUTHORIZED" });
  });

  it("returns FORBIDDEN for the wrong role", async () => {
    signedInAs("AGENT");
    expect(await action({ n: 1 })).toEqual({ ok: false, error: "FORBIDDEN" });
  });

  it("returns INVALID with field errors for bad input", async () => {
    signedInAs("ADMIN");
    expect(await action({ n: "x" })).toMatchObject({ ok: false, error: "INVALID" });
  });

  it("runs the handler with the session actor on valid input", async () => {
    signedInAs("ADMIN");
    expect(await action({ n: 2 })).toEqual({ ok: true, data: "u1:4" });
  });

  it("maps ConflictError", async () => {
    signedInAs("ADMIN");
    const failing = createAction({
      roles: ["ADMIN"],
      schema: z.object({}),
      handler: async () => {
        throw new ConflictError("déjà vendu");
      },
    });
    expect(await failing({})).toEqual({ ok: false, error: "CONFLICT", message: "déjà vendu" });
  });
});
