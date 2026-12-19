import { ConflictError } from "@/shared/actions/safe-action";
import { PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION, pgErrorCode } from "@/shared/db/errors";

import { customerRepository } from "./repository";
import type { CustomerInput } from "./schema";

function translate(error: unknown): never {
  const code = pgErrorCode(error);
  if (code === PG_UNIQUE_VIOLATION) throw new ConflictError("Ce client existe déjà.");
  if (code === PG_FOREIGN_KEY_VIOLATION) {
    throw new ConflictError("Impossible de supprimer : des ventes sont liées à ce client.");
  }
  throw error;
}

const toValues = (input: CustomerInput) => ({ ...input, address: input.address || null });

export const customerService = {
  list: () => customerRepository.list(),

  async create(input: CustomerInput) {
    try {
      return await customerRepository.create(toValues(input));
    } catch (error) {
      return translate(error);
    }
  },

  async update(id: number, input: CustomerInput) {
    try {
      const row = await customerRepository.update(id, toValues(input));
      if (!row) throw new ConflictError("Client introuvable.");
      return row;
    } catch (error) {
      return translate(error);
    }
  },

  async remove(id: number) {
    try {
      if (!(await customerRepository.remove(id))) throw new ConflictError("Client introuvable.");
    } catch (error) {
      translate(error);
    }
  },
};
