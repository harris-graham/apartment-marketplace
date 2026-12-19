"use server";

import { revalidatePath } from "next/cache";

import { createAction } from "@/shared/actions/safe-action";

import { saleInput } from "./schema";
import { saleService } from "./service";

export const sellApartment = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: saleInput,
  handler: async (input, actor) => {
    const row = await saleService.sell(input, actor.id);
    revalidatePath("/admin/apartments");
    revalidatePath("/admin/sales");
    return { id: row?.id };
  },
});
