import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConflictError } from "@/shared/actions/safe-action";

vi.mock("./repository", () => ({
  customerRepository: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));
vi.mock("@/shared/auth/guard", () => ({
  requireRole: vi.fn(),
  UnauthorizedError: class extends Error {},
  ForbiddenError: class extends Error {},
}));

import { customerRepository as repo } from "./repository";
import { customerService } from "./service";

const input = { name: "Rakoto", phone: "0340000000", address: "" };
const pgError = (code: string) => Object.assign(new Error("pg"), { code });

describe("customerService", () => {
  beforeEach(() => vi.clearAllMocks());

  it("stores an empty address as null", async () => {
    vi.mocked(repo.create).mockResolvedValue({ id: 1 } as never);
    await customerService.create(input);
    expect(repo.create).toHaveBeenCalledWith({ ...input, address: null });
  });

  it("keeps a provided address", async () => {
    vi.mocked(repo.update).mockResolvedValue({ id: 1 } as never);
    await customerService.update(1, { ...input, address: "Lot 2" });
    expect(repo.update).toHaveBeenCalledWith(1, { ...input, address: "Lot 2" });
  });

  it("maps unique and foreign key violations to a ConflictError", async () => {
    vi.mocked(repo.create).mockRejectedValue(pgError("23505"));
    await expect(customerService.create(input)).rejects.toBeInstanceOf(ConflictError);
    vi.mocked(repo.remove).mockRejectedValue(pgError("23503"));
    await expect(customerService.remove(1)).rejects.toBeInstanceOf(ConflictError);
  });

  it("reports a missing customer on update and delete", async () => {
    vi.mocked(repo.update).mockResolvedValue(undefined as never);
    vi.mocked(repo.remove).mockResolvedValue(false);
    await expect(customerService.update(9, input)).rejects.toBeInstanceOf(ConflictError);
    await expect(customerService.remove(9)).rejects.toBeInstanceOf(ConflictError);
  });

  it("rethrows unknown errors", async () => {
    vi.mocked(repo.create).mockRejectedValue(new Error("boom"));
    await expect(customerService.create(input)).rejects.toThrow("boom");
  });

  it("lists through the repository", async () => {
    vi.mocked(repo.list).mockResolvedValue([{ id: 1 }] as never);
    await expect(customerService.list()).resolves.toEqual([{ id: 1 }]);
  });
});
