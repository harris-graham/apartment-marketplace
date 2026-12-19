import { ConflictError } from "@/shared/actions/safe-action";
import { PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION, pgErrorCode } from "@/shared/db/errors";

import { provinceRepository } from "./repository";
import type { ProvinceInput } from "./schema";

function translate(error: unknown): never {
  const code = pgErrorCode(error);
  if (code === PG_UNIQUE_VIOLATION) throw new ConflictError("Cette province existe déjà.");
  if (code === PG_FOREIGN_KEY_VIOLATION) {
    throw new ConflictError("Impossible de supprimer : des bureaux dépendent de cette province.");
  }
  throw error;
}

export const provinceService = {
  list: () => provinceRepository.list(),

  async create(input: ProvinceInput) {
    try {
      return await provinceRepository.create(input);
    } catch (error) {
      return translate(error);
    }
  },

  async update(id: number, input: ProvinceInput) {
    try {
      const row = await provinceRepository.update(id, input);
      if (!row) throw new ConflictError("Province introuvable.");
      return row;
    } catch (error) {
      return translate(error);
    }
  },

  async remove(id: number) {
    try {
      if (!(await provinceRepository.remove(id))) throw new ConflictError("Province introuvable.");
    } catch (error) {
      translate(error);
    }
  },
};
