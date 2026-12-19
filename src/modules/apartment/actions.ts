"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAction } from "@/shared/actions/safe-action";

import { apartmentInput, imageUploadInput } from "./schema";
import { apartmentService } from "./service";

const idInput = z.object({ id: z.number().int().positive() });

export const createApartment = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: apartmentInput,
  handler: async (input) => {
    const row = await apartmentService.create(input);
    revalidatePath("/admin/apartments");
    return row;
  },
});

export const updateApartment = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: apartmentInput.extend(idInput.shape),
  handler: async ({ id, ...input }) => {
    const row = await apartmentService.update(id, input);
    revalidatePath("/admin/apartments");
    return row;
  },
});

export const deleteApartment = createAction({
  roles: ["ADMIN"],
  schema: idInput,
  handler: async ({ id }) => {
    await apartmentService.remove(id);
    revalidatePath("/admin/apartments");
  },
});

export const uploadApartmentImage = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: imageUploadInput,
  handler: async ({ apartmentId, file }) => {
    const row = await apartmentService.addImage(apartmentId, file);
    revalidatePath("/admin/apartments");
    return row;
  },
});

export const deleteApartmentImage = createAction({
  roles: ["ADMIN", "AGENT"],
  schema: idInput,
  handler: async ({ id }) => {
    await apartmentService.removeImage(id);
    revalidatePath("/admin/apartments");
  },
});
