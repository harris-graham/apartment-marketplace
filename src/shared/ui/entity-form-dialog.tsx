"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type Resolver,
} from "react-hook-form";
import type { z } from "zod";

import type { ActionResult } from "@/shared/actions/safe-action";

export type Field<V extends FieldValues> = {
  name: Path<V>;
  label: string;
  type?: "text" | "number" | "tel" | "email" | "password" | "select";
  /** Required when type is "select"; numeric option values are submitted as numbers. */
  options?: { value: number | string; label: string }[];
};

const CONTROL_CLASS = "w-full rounded-md border border-zinc-300 px-3 py-2";

type Props<V extends FieldValues> = {
  title: string;
  trigger: string;
  schema: z.ZodType<V, V>;
  fields: Field<V>[];
  defaultValues: DefaultValues<V>;
  submit: (values: V) => Promise<ActionResult<unknown>>;
  /** Runs after a successful submit instead of the default page refresh. */
  onSuccess?: (data: unknown) => void;
};

const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: "Session expirée, reconnectez-vous.",
  FORBIDDEN: "Vous n'avez pas les droits nécessaires.",
  INVALID: "Données invalides.",
  CONFLICT: "Conflit.",
  INTERNAL: "Erreur inattendue.",
};

/** Create/edit dialog driven entirely by a Zod schema and a field list. */
export function EntityFormDialog<V extends FieldValues>({
  title,
  trigger,
  schema,
  fields,
  defaultValues,
  submit,
  onSuccess,
}: Props<V>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<V>({
    resolver: zodResolver(schema) as Resolver<V>,
    defaultValues,
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    void form.handleSubmit((values) => {
      setServerError(null);
      startTransition(async () => {
        const result = await submit(values);
        if (result.ok) {
          dialog.current?.close();
          form.reset(values);
          if (onSuccess) onSuccess(result.data);
          else router.refresh();
        } else {
          setServerError(result.message ?? ERROR_MESSAGES[result.error] ?? "Erreur.");
        }
      });
    })(event);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700"
      >
        {trigger}
      </button>
      <dialog ref={dialog} className="m-auto w-full max-w-md rounded-lg p-6 backdrop:bg-black/40">
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <h2 className="text-lg font-semibold">{title}</h2>
          {fields.map((field) => (
            <label key={field.name} className="block text-sm">
              <span className="mb-1 block font-medium">{field.label}</span>
              {field.type === "select" ? (
                <select
                  {...form.register(field.name, { valueAsNumber: typeof field.options?.[0]?.value === "number" })}
                  className={CONTROL_CLASS}
                >
                  <option value="">—</option>
                  {field.options?.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type ?? "text"}
                  {...form.register(field.name, { valueAsNumber: field.type === "number" })}
                  className={CONTROL_CLASS}
                />
              )}
              <span className="mt-1 block text-xs text-red-600">
                {form.formState.errors[field.name]?.message as string | undefined}
              </span>
            </label>
          ))}
          {serverError ? <p className="text-sm text-red-600">{serverError}</p> : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="rounded-md px-3 py-1.5 text-sm hover:bg-zinc-100"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
            >
              Enregistrer
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
