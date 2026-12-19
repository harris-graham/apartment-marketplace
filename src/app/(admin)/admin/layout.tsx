import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getActor } from "@/shared/auth/guard";

import { SignOutButton } from "./sign-out-button";

const NAV = [
  { href: "/admin/provinces", label: "Provinces", adminOnly: false },
  { href: "/admin/offices", label: "Bureaux", adminOnly: false },
  { href: "/admin/sites", label: "Sites", adminOnly: false },
  { href: "/admin/apartments", label: "Appartements", adminOnly: false },
  { href: "/admin/customers", label: "Clients", adminOnly: false },
  { href: "/admin/sales", label: "Ventes", adminOnly: true },
  { href: "/admin/officers", label: "Agents", adminOnly: true },
] as const;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const actor = await getActor();
  if (!actor) redirect("/login");

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-3">
          <Link href="/admin" className="font-semibold">
            APART SHOP
          </Link>
          <nav className="flex flex-1 gap-4 text-sm">
            {NAV.filter((item) => !item.adminOnly || actor.role === "ADMIN").map((item) => (
              <Link key={item.href} href={item.href} className="text-zinc-600 hover:text-zinc-900">
                {item.label}
              </Link>
            ))}
          </nav>
          <span className="text-sm text-zinc-500">{actor.name}</span>
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-6">{children}</main>
    </div>
  );
}
