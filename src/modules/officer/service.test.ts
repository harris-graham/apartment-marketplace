import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConflictError } from "@/shared/actions/safe-action";

vi.mock("./repository", () => ({
  officerRepository: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));
vi.mock("better-auth/crypto", () => ({ hashPassword: vi.fn(async (p: string) => `hash:${p}`) }));
vi.mock("@/shared/auth/guard", () => ({
  requireRole: vi.fn(),
  UnauthorizedError: class extends Error {},
  ForbiddenError: class extends Error {},
}));

import { officerRepository as repo } from "./repository";
import { officerService } from "./service";

const input = {
  name: "Rina",
  email: "rina@example.com",
  phone: "",
  address: "",
  role: "AGENT" as const,
};
const pgError = (code: string) => Object.assign(new Error("pg"), { code });

describe("officerService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("hashes the password and stores empty contact fields as null", async () => {
    vi.mocked(repo.create).mockResolvedValue({ id: "x" } as never);
    await officerService.create({ ...input, password: "secret123" });
    expect(repo.create).toHaveBeenCalledWith(
      expect.any(String),
      { name: "Rina", email: "rina@example.com", phone: null, address: null, role: "AGENT" },
      "hash:secret123",
    );
  });

  it("maps a duplicate email to a ConflictError", async () => {
    vi.mocked(repo.create).mockRejectedValue(pgError("23505"));
    await expect(officerService.create({ ...input, password: "secret123" })).rejects.toBeInstanceOf(
      ConflictError,
    );
  });

  it("refuses to demote or delete yourself", async () => {
    await expect(officerService.update("me", "me", input)).rejects.toBeInstanceOf(ConflictError);
    await expect(officerService.remove("me", "me")).rejects.toBeInstanceOf(ConflictError);
    expect(repo.update).not.toHaveBeenCalled();
    expect(repo.remove).not.toHaveBeenCalled();
  });

  it("lets an admin edit another officer and keep their own admin role", async () => {
    vi.mocked(repo.update).mockResolvedValue({ id: "other" } as never);
    await officerService.update("me", "other", input);
    await officerService.update("me", "me", { ...input, role: "ADMIN" });
    expect(repo.update).toHaveBeenCalledTimes(2);
  });

  it("reports a missing officer and a foreign key violation", async () => {
    vi.mocked(repo.update).mockResolvedValue(undefined as never);
    await expect(officerService.update("me", "gone", input)).rejects.toBeInstanceOf(ConflictError);
    vi.mocked(repo.remove).mockRejectedValue(pgError("23503"));
    await expect(officerService.remove("me", "other")).rejects.toBeInstanceOf(ConflictError);
  });

  it("lists through the repository", async () => {
    vi.mocked(repo.list).mockResolvedValue([{ id: 1 }] as never);
    await expect(officerService.list()).resolves.toEqual([{ id: 1 }]);
  });
});
