"use client";

import { useRouter } from "next/navigation";

import { authClient } from "@/shared/auth/client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      className="text-sm text-zinc-600 hover:text-zinc-900"
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      Déconnexion
    </button>
  );
}
