import { hashPassword } from "better-auth/crypto";

import { ConflictError } from "@/shared/actions/safe-action";
import { PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION, pgErrorCode } from "@/shared/db/errors";

import { officerRepository, type OfficerValues } from "./repository";
import type { NewOfficerInput, OfficerInput } from "./schema";

function translate(error: unknown): never {
  const code = pgErrorCode(error);
  if (code === PG_UNIQUE_VIOLATION) throw new ConflictError("Cet email est déjà utilisé.");
  if (code === PG_FOREIGN_KEY_VIOLATION) {
    throw new ConflictError("Impossible de supprimer : des ventes sont liées à cet agent.");
  }
  throw error;
}

const toValues = ({ phone, address, ...rest }: OfficerInput): OfficerValues => ({
  ...rest,
  phone: phone || null,
  address: address || null,
});

export const officerService = {
  list: () => officerRepository.list(),

  async create({ password, ...input }: NewOfficerInput) {
    try {
      return await officerRepository.create(crypto.randomUUID(), toValues(input), await hashPassword(password));
    } catch (error) {
      return translate(error);
    }
  },

  /** `actorId` is the signed-in officer: nobody can change their own role. */
  async update(actorId: string, id: string, input: OfficerInput) {
    if (actorId === id && input.role !== "ADMIN") {
      throw new ConflictError("Vous ne pouvez pas retirer votre propre rôle d'administrateur.");
    }
    try {
      const row = await officerRepository.update(id, toValues(input));
      if (!row) throw new ConflictError("Agent introuvable.");
      return row;
    } catch (error) {
      return translate(error);
    }
  },

  async remove(actorId: string, id: string) {
    if (actorId === id) throw new ConflictError("Vous ne pouvez pas supprimer votre propre compte.");
    try {
      if (!(await officerRepository.remove(id))) throw new ConflictError("Agent introuvable.");
    } catch (error) {
      translate(error);
    }
  },
};
