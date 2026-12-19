import Link from "next/link";
import type { ReactNode } from "react";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-xl font-semibold">
            APART SHOP
          </Link>
          <Link href="/admin" className="text-sm underline">
            Espace agents
          </Link>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</div>
      <footer className="border-t border-zinc-200 py-6 text-center text-sm text-zinc-500">
        © APART SHOP — Appartements à vendre
      </footer>
    </>
  );
}
