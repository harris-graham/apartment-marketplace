import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConflictError } from "@/shared/actions/safe-action";

vi.mock("./repository", () => ({
  saleRepository: { list: vi.fn(), findById: vi.fn(), create: vi.fn() },
}));
vi.mock("@/modules/apartment/service", () => ({ apartmentService: { markSold: vi.fn() } }));
vi.mock("@/shared/db/transaction", () => ({
  runInTransaction: vi.fn((fn: (tx: unknown) => unknown) => fn("tx")),
}));
vi.mock("@/shared/auth/guard", () => ({
  requireRole: vi.fn(),
  UnauthorizedError: class extends Error {},
  ForbiddenError: class extends Error {},
}));

import { apartmentService } from "@/modules/apartment/service";
import { runInTransaction } from "@/shared/db/transaction";

import { saleRepository as repo } from "./repository";
import { saleService } from "./service";

const input = { apartmentId: 4, customerId: 2, type: "CASH" as const };
const pgError = (code: string) => Object.assign(new Error("pg"), { code });

describe("saleService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(runInTransaction).mockImplementation((fn) => fn("tx" as never));
    vi.mocked(apartmentService.markSold).mockResolvedValue(90_000_000);
    vi.mocked(repo.create).mockResolvedValue({ id: 9 } as never);
  });

  it("bills the apartment price and records the session officer", async () => {
    await saleService.sell({ ...input, totalMga: 1, officerId: "forged" } as never, "officer-1");
    expect(apartmentService.markSold).toHaveBeenCalledWith("tx", 4);
    expect(repo.create).toHaveBeenCalledWith(
      "tx",
      expect.objectContaining({
        apartmentId: 4,
        customerId: 2,
        type: "CASH",
        officerId: "officer-1",
        totalMga: 90_000_000,
      }),
    );
  });

  it("inserts nothing when the apartment is not available", async () => {
    vi.mocked(apartmentService.markSold).mockRejectedValue(new ConflictError("déjà vendu"));
    await expect(saleService.sell(input, "o")).rejects.toBeInstanceOf(ConflictError);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("maps the unique constraint to 'already sold'", async () => {
    vi.mocked(repo.create).mockRejectedValue(pgError("23505"));
    await expect(saleService.sell(input, "o")).rejects.toThrow("Appartement déjà vendu.");
  });

  it("maps a foreign key violation to 'unknown customer'", async () => {
    vi.mocked(repo.create).mockRejectedValue(pgError("23503"));
    await expect(saleService.sell(input, "o")).rejects.toThrow("Client introuvable.");
  });

  it("rethrows unexpected errors untouched", async () => {
    const boom = new Error("boom");
    vi.mocked(repo.create).mockRejectedValue(boom);
    await expect(saleService.sell(input, "o")).rejects.toBe(boom);
  });

  it("returns an invoice, or reports the sale missing", async () => {
    vi.mocked(repo.findById)
      .mockResolvedValueOnce({ id: 9 } as never)
      .mockResolvedValueOnce(undefined as never);
    await expect(saleService.invoice(9)).resolves.toEqual({ id: 9 });
    await expect(saleService.invoice(10)).rejects.toThrow("Vente introuvable.");
  });

  it("lists through the repository", async () => {
    vi.mocked(repo.list).mockResolvedValue([{ id: 1 }] as never);
    await expect(saleService.list()).resolves.toEqual([{ id: 1 }]);
  });
});
