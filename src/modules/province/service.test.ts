import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConflictError } from "@/shared/actions/safe-action";

vi.mock("./repository", () => ({
  provinceRepository: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));
vi.mock("@/shared/auth/guard", () => ({
  requireRole: vi.fn(),
  UnauthorizedError: class extends Error {},
  ForbiddenError: class extends Error {},
}));

import { provinceRepository as repo } from "./repository";
import { provinceService } from "./service";

const pgError = (code: string) => Object.assign(new Error("pg"), { code });

describe("provinceService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a province", async () => {
    vi.mocked(repo.create).mockResolvedValue({ id: 1, name: "Analamanga" } as never);
    await expect(provinceService.create({ name: "Analamanga" })).resolves.toMatchObject({ id: 1 });
  });

  it("maps a unique violation to a ConflictError", async () => {
    vi.mocked(repo.create).mockRejectedValue(pgError("23505"));
    await expect(provinceService.create({ name: "X" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("maps a foreign key violation on delete to a ConflictError", async () => {
    vi.mocked(repo.remove).mockRejectedValue(pgError("23503"));
    await expect(provinceService.remove(1)).rejects.toBeInstanceOf(ConflictError);
  });

  it("reports a missing province on update and delete", async () => {
    vi.mocked(repo.update).mockResolvedValue(undefined as never);
    vi.mocked(repo.remove).mockResolvedValue(false);
    await expect(provinceService.update(9, { name: "X" })).rejects.toBeInstanceOf(ConflictError);
    await expect(provinceService.remove(9)).rejects.toBeInstanceOf(ConflictError);
  });

  it("rethrows unknown errors", async () => {
    vi.mocked(repo.create).mockRejectedValue(new Error("boom"));
    await expect(provinceService.create({ name: "X" })).rejects.toThrow("boom");
  });

  it("lists through the repository", async () => {
    vi.mocked(repo.list).mockResolvedValue([{ id: 1 }] as never);
    await expect(provinceService.list()).resolves.toEqual([{ id: 1 }]);
  });

  it("updates a row", async () => {
    vi.mocked(repo.update).mockResolvedValue({ id: 1 } as never);
    await expect(provinceService.update(1, { name: "B" })).resolves.toEqual({ id: 1 });
  });
});
