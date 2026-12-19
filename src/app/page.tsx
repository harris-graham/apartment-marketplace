import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl p-10">
      <h1 className="text-3xl font-semibold">APART SHOP</h1>
      <p className="mt-2 text-zinc-600">Le catalogue public arrive bientôt.</p>
      <Link href="/admin" className="mt-6 inline-block underline">
        Espace agents
      </Link>
    </main>
  );
}
