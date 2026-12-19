"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/shared/actions/safe-action";

import { newOfficerInput, officerInput } from "./schema";
import { officerService } from "./service";

const idInput = z.object({ id: z.string().min(1) });

// Officer management is ADMIN-only: agents are rejected by createAction before any code runs.
export const createOfficer = createAction({
  roles: ["ADMIN"],
  schema: newOfficerInput,
  handler: async (input) => {
    const row = await officerService.create(input);
    revalidatePath("/admin/officers");
    return row;
  },
});

export const updateOfficer = createAction({
  roles: ["ADMIN"],
  schema: officerInput.extend(idInput.shape),
  handler: async ({ id, ...input }, actor) => {
    const row = await officerService.update(actor.id, id, input);
    revalidatePath("/admin/officers");
    return row;
  },
});

export const deleteOfficer = createAction({
  roles: ["ADMIN"],
  schema: idInput,
  handler: async ({ id }, actor) => {
    await officerService.remove(actor.id, id);
    revalidatePath("/admin/officers");
  },
});
