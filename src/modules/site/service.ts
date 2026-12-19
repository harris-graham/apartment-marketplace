import { ConflictError } from "@/shared/actions/safe-action";
import { PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION, pgErrorCode } from "@/shared/db/errors";

import { siteRepository } from "./repository";
import type { SiteInput } from "./schema";

function translate(error: unknown): never {
  const code = pgErrorCode(error);
  if (code === PG_UNIQUE_VIOLATION) throw new ConflictError("Ce site existe déjà.");
  if (code === PG_FOREIGN_KEY_VIOLATION) {
    throw new ConflictError("Opération impossible : bureau inconnu ou appartements rattachés.");
  }
  throw error;
}

export const siteService = {
  list: () => siteRepository.list(),

  async create(input: SiteInput) {
    try {
      return await siteRepository.create(input);
    } catch (error) {
      return translate(error);
    }
  },

  async update(id: number, input: SiteInput) {
    try {
      const row = await siteRepository.update(id, input);
      if (!row) throw new ConflictError("Site introuvable.");
      return row;
    } catch (error) {
      return translate(error);
    }
  },

  async remove(id: number) {
    try {
      if (!(await siteRepository.remove(id))) throw new ConflictError("Site introuvable.");
    } catch (error) {
      translate(error);
    }
  },
};
