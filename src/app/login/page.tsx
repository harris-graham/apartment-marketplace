import { redirect } from "next/navigation";

import { getActor } from "@/shared/auth/guard";

import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await getActor()) redirect("/admin");
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">Connexion</h1>
      <LoginForm />
    </main>
  );
}
