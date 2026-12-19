"use client";

import Image from "next/image";
import { useState } from "react";

export function Gallery({ urls, alt }: { urls: string[]; alt: string }) {
  const [current, setCurrent] = useState(0);
  const selected = urls[current];

  if (!selected) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-zinc-100 text-zinc-400">
        Pas de photo
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-zinc-100">
        <Image src={selected} alt={alt} fill unoptimized sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" priority />
      </div>
      {urls.length > 1 ? (
        <ul className="flex gap-2 overflow-x-auto">
          {urls.map((url, index) => (
            <li key={url}>
              <button
                type="button"
                onClick={() => setCurrent(index)}
                aria-label={`Photo ${index + 1}`}
                aria-current={index === current}
                className={`relative block h-16 w-24 overflow-hidden rounded border-2 ${
                  index === current ? "border-zinc-900" : "border-transparent"
                }`}
              >
                <Image src={url} alt="" fill unoptimized sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
