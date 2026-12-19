"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/shared/actions/safe-action";

import { officeInput } from "./schema";
import { officeService } from "./service";

const idInput = z.object({ id: z.number().int().positive() });

export const createOffice = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: officeInput,
  handler: async (input) => {
    const row = await officeService.create(input);
    revalidatePath("/admin/offices");
    return row;
  },
});

export const updateOffice = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: officeInput.extend(idInput.shape),
  handler: async ({ id, ...input }) => {
    const row = await officeService.update(id, input);
    revalidatePath("/admin/offices");
    return row;
  },
});

export const deleteOffice = createAction({
  roles: ["ADMIN"],
  schema: idInput,
  handler: async ({ id }) => {
    await officeService.remove(id);
    revalidatePath("/admin/offices");
  },
});
