"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/shared/actions/safe-action";

import { provinceInput } from "./schema";
import { provinceService } from "./service";

const idInput = z.object({ id: z.number().int().positive() });

export const createProvince = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: provinceInput,
  handler: async (input) => {
    const row = await provinceService.create(input);
    revalidatePath("/admin/provinces");
    return row;
  },
});

export const updateProvince = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: provinceInput.extend(idInput.shape),
  handler: async ({ id, ...input }) => {
    const row = await provinceService.update(id, input);
    revalidatePath("/admin/provinces");
    return row;
  },
});

export const deleteProvince = createAction({
  roles: ["ADMIN"],
  schema: idInput,
  handler: async ({ id }) => {
    await provinceService.remove(id);
    revalidatePath("/admin/provinces");
  },
});
