"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { deleteApartmentImage, uploadApartmentImage } from "../actions";

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_BYTES = 5 * 1024 * 1024;

type Props = {
  apartmentId: number;
  images: { id: number; url: string }[];
  readOnly: boolean;
};

/** Photo gallery dialog for one apartment: thumbnails, upload and delete. */
export function ImageManager({ apartmentId, images, readOnly }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function upload(file: File) {
    if (file.size > MAX_BYTES) {
      setError("Image trop lourde (5 Mo maximum).");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await uploadApartmentImage({ apartmentId, file });
      if (!result.ok) setError(result.message ?? "Envoi impossible.");
      if (input.current) input.current.value = "";
      router.refresh();
    });
  }

  function remove(imageId: number) {
    if (!confirm("Supprimer cette photo ?")) return;
    startTransition(async () => {
      const result = await deleteApartmentImage({ id: imageId });
      if (!result.ok) setError(result.message ?? "Suppression impossible.");
      router.refresh();
    });
  }

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="text-sm hover:underline">
        Photos ({images.length})
      </button>
      <dialog ref={dialog} className="m-auto w-full max-w-2xl rounded-lg p-6 text-left backdrop:bg-black/40">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Photos</h2>
          {images.length === 0 ? <p className="text-sm text-zinc-500">Aucune photo.</p> : null}
          <ul className="grid grid-cols-3 gap-3">
            {images.map((image) => (
              <li key={image.id} className="space-y-1">
                <Image
                  src={image.url}
                  alt=""
                  width={200}
                  height={150}
                  unoptimized
                  className="h-28 w-full rounded-md object-cover"
                />
                {readOnly ? null : (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => remove(image.id)}
                    className="text-xs text-red-600 hover:underline disabled:opacity-50"
                  >
                    Supprimer
                  </button>
                )}
              </li>
            ))}
          </ul>
          {readOnly ? null : (
            <input
              ref={input}
              type="file"
              accept={ACCEPT}
              disabled={pending}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) upload(file);
              }}
              className="block text-sm"
            />
          )}
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="rounded-md px-3 py-1.5 text-sm hover:bg-zinc-100"
            >
              Fermer
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
