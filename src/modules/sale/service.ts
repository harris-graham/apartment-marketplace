import { apartmentService } from "@/modules/apartment/service";
import { ConflictError } from "@/shared/actions/safe-action";
import { PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION, pgErrorCode } from "@/shared/db/errors";
import { runInTransaction } from "@/shared/db/transaction";

import { saleRepository } from "./repository";
import type { SaleInput } from "./schema";

function translate(error: unknown): never {
  const code = pgErrorCode(error);
  if (code === PG_UNIQUE_VIOLATION) throw new ConflictError("Appartement déjà vendu.");
  if (code === PG_FOREIGN_KEY_VIOLATION) throw new ConflictError("Client introuvable.");
  throw error;
}

export const saleService = {
  list: () => saleRepository.list(),

  /**
   * Sells an apartment. The officer comes from the session and the total from the apartment
   * price: neither is trusted from the client. Marking SOLD and inserting the sale happen in
   * one transaction, so a failure leaves the apartment available.
   */
  async sell(input: SaleInput, officerId: string) {
    try {
      return await runInTransaction(async (tx) => {
        const totalMga = await apartmentService.markSold(tx, input.apartmentId);
        return saleRepository.create(tx, { ...input, officerId, totalMga });
      });
    } catch (error) {
      return translate(error);
    }
  },

  async invoice(id: number) {
    const row = await saleRepository.findById(id);
    if (!row) throw new ConflictError("Vente introuvable.");
    return row;
  },
};
