import { ConflictError } from "@/shared/actions/safe-action";
import { PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION, pgErrorCode } from "@/shared/db/errors";

import { officeRepository } from "./repository";
import type { OfficeInput } from "./schema";

function translate(error: unknown): never {
  const code = pgErrorCode(error);
  if (code === PG_UNIQUE_VIOLATION) throw new ConflictError("Ce bureau existe déjà.");
  if (code === PG_FOREIGN_KEY_VIOLATION) {
    throw new ConflictError("Opération impossible : province inconnue ou sites rattachés.");
  }
  throw error;
}

export const officeService = {
  list: () => officeRepository.list(),

  async create(input: OfficeInput) {
    try {
      return await officeRepository.create(input);
    } catch (error) {
      return translate(error);
    }
  },

  async update(id: number, input: OfficeInput) {
    try {
      const row = await officeRepository.update(id, input);
      if (!row) throw new ConflictError("Bureau introuvable.");
      return row;
    } catch (error) {
      return translate(error);
    }
  },

  async remove(id: number) {
    try {
      if (!(await officeRepository.remove(id))) throw new ConflictError("Bureau introuvable.");
    } catch (error) {
      translate(error);
    }
  },
};
