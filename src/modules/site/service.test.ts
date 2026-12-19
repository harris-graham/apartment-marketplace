import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConflictError } from "@/shared/actions/safe-action";

vi.mock("./repository", () => ({
  siteRepository: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));
vi.mock("@/shared/auth/guard", () => ({
  requireRole: vi.fn(),
  UnauthorizedError: class extends Error {},
  ForbiddenError: class extends Error {},
}));

import { siteRepository as repo } from "./repository";
import { siteService } from "./service";

const input = { location: "Ivandry", areaM2: 120, officeId: 1 };
const pgError = (code: string) => Object.assign(new Error("pg"), { code });

describe("siteService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates a site", async () => {
    vi.mocked(repo.create).mockResolvedValue({ id: 1, ...input } as never);
    await expect(siteService.create(input)).resolves.toMatchObject({ id: 1 });
  });

  it("maps unique and foreign key violations to a ConflictError", async () => {
    vi.mocked(repo.create).mockRejectedValue(pgError("23505"));
    await expect(siteService.create(input)).rejects.toBeInstanceOf(ConflictError);
    vi.mocked(repo.remove).mockRejectedValue(pgError("23503"));
    await expect(siteService.remove(1)).rejects.toBeInstanceOf(ConflictError);
  });

  it("reports a missing site on update and delete", async () => {
    vi.mocked(repo.update).mockResolvedValue(undefined as never);
    vi.mocked(repo.remove).mockResolvedValue(false);
    await expect(siteService.update(9, input)).rejects.toBeInstanceOf(ConflictError);
    await expect(siteService.remove(9)).rejects.toBeInstanceOf(ConflictError);
  });

  it("rethrows unknown errors", async () => {
    vi.mocked(repo.create).mockRejectedValue(new Error("boom"));
    await expect(siteService.create(input)).rejects.toThrow("boom");
  });

  it("lists through the repository", async () => {
    vi.mocked(repo.list).mockResolvedValue([{ id: 1 }] as never);
    await expect(siteService.list()).resolves.toEqual([{ id: 1 }]);
  });

  it("updates a row", async () => {
    vi.mocked(repo.update).mockResolvedValue({ id: 1 } as never);
    await expect(siteService.update(1, input)).resolves.toEqual({ id: 1 });
  });
});
