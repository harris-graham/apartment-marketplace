"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/shared/actions/safe-action";

import { customerInput } from "./schema";
import { customerService } from "./service";

const idInput = z.object({ id: z.number().int().positive() });

export const createCustomer = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: customerInput,
  handler: async (input) => {
    const row = await customerService.create(input);
    revalidatePath("/admin/customers");
    return row;
  },
});

export const updateCustomer = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: customerInput.extend(idInput.shape),
  handler: async ({ id, ...input }) => {
    const row = await customerService.update(id, input);
    revalidatePath("/admin/customers");
    return row;
  },
});

export const deleteCustomer = createAction({
  roles: ["ADMIN"],
  schema: idInput,
  handler: async ({ id }) => {
    await customerService.remove(id);
    revalidatePath("/admin/customers");
  },
});
