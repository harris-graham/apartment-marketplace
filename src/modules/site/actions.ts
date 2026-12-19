"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/shared/actions/safe-action";

import { siteInput } from "./schema";
import { siteService } from "./service";

const idInput = z.object({ id: z.number().int().positive() });

export const createSite = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: siteInput,
  handler: async (input) => {
    const row = await siteService.create(input);
    revalidatePath("/admin/sites");
    return row;
  },
});

export const updateSite = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: siteInput.extend(idInput.shape),
  handler: async ({ id, ...input }) => {
    const row = await siteService.update(id, input);
    revalidatePath("/admin/sites");
    return row;
  },
});

export const deleteSite = createAction({
  roles: ["ADMIN"],
  schema: idInput,
  handler: async ({ id }) => {
    await siteService.remove(id);
    revalidatePath("/admin/sites");
  },
});
