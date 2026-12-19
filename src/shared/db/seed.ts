import "dotenv/config";

import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";

import { account, officer } from "@/modules/officer/schema";
import { province } from "@/modules/province/schema";

async function main() {
  const { db } = await import("./client");
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required");

  const [existing] = await db.select({ id: officer.id }).from(officer).where(eq(officer.email, email));
  if (!existing) {
    const id = crypto.randomUUID();
    await db.transaction(async (tx) => {
      await tx.insert(officer).values({ id, name: "Administrateur", email, role: "ADMIN", emailVerified: true });
      await tx.insert(account).values({
        id: crypto.randomUUID(),
        accountId: id,
        providerId: "credential",
        userId: id,
        password: await hashPassword(password),
      });
    });
    console.log(`Admin created: ${email}`);
  }

  await db
    .insert(province)
    .values(["Analamanga", "Atsinanana", "Boeny", "Diana", "Haute Matsiatra"].map((name) => ({ name })))
    .onConflictDoNothing();
  console.log("Seed done");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
