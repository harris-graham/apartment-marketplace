import "dotenv/config";

import { hashPassword } from "better-auth/crypto";
import { count, eq } from "drizzle-orm";

import { apartment } from "@/modules/apartment/schema";
import { customer } from "@/modules/customer/schema";
import { account, officer } from "@/modules/officer/schema";
import { office } from "@/modules/office/schema";
import { province } from "@/modules/province/schema";
import { site } from "@/modules/site/schema";

import type { Database } from "./client";

const PROVINCES = ["Analamanga", "Atsinanana", "Boeny", "Diana", "Haute Matsiatra"];

const OFFICES = [
  { name: "Agence Antananarivo", address: "Lot II M 5 Analakely", province: "Analamanga" },
  { name: "Agence Toamasina", address: "12 Boulevard Joffre", province: "Atsinanana" },
  { name: "Agence Mahajanga", address: "Rue du Commerce", province: "Boeny" },
];

const SITES = [
  { location: "Ivandry", areaM2: 4200, office: "Agence Antananarivo" },
  { location: "Ambatobe", areaM2: 6800, office: "Agence Antananarivo" },
  { location: "Ambohijatovo", areaM2: 3500, office: "Agence Antananarivo" },
  { location: "Bazary Be", areaM2: 5100, office: "Agence Toamasina" },
  { location: "Amborovy", areaM2: 7300, office: "Agence Mahajanga" },
];

const CUSTOMERS = [
  { name: "Rakoto Jean", phone: "0341122233", address: "Lot 45 Ambohimanarina" },
  { name: "Rasoa Marie", phone: "0332233344", address: "12 Rue Rainandriamampandry" },
  { name: "Randria Paul", phone: "0323344455", address: "Cité des 67 Ha" },
  { name: "Razafy Lalao", phone: "0384455566", address: "Tanambao V, Toamasina" },
];

async function seedAdmin(db: Database) {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required");

  const [existing] = await db.select({ id: officer.id }).from(officer).where(eq(officer.email, email));
  if (existing) return;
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

/** Demo catalogue, inserted once: skipped as soon as any office exists. */
async function seedDemo(db: Database) {
  const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(office);
  if (total > 0) return;

  await db.transaction(async (tx) => {
    const provinces = await tx.select().from(province);
    const provinceId = (name: string) => {
      const found = provinces.find((p) => p.name === name);
      if (!found) throw new Error(`Unknown province ${name}`);
      return found.id;
    };

    const offices = await tx
      .insert(office)
      .values(OFFICES.map(({ province: name, ...rest }) => ({ ...rest, provinceId: provinceId(name) })))
      .returning();
    const sites = await tx
      .insert(site)
      .values(
        SITES.map(({ office: officeName, ...rest }) => {
          const parent = offices.find((o) => o.name === officeName);
          if (!parent) throw new Error(`Unknown office ${officeName}`);
          return { ...rest, officeId: parent.id };
        }),
      )
      .returning();

    await tx.insert(apartment).values(
      Array.from({ length: 20 }, (_, index) => {
        const parent = sites[index % sites.length];
        if (!parent) throw new Error("No site to attach apartments to");
        return {
          address: `Lot ${index + 1} ${parent.location}`,
          priceMga: (60 + ((index * 17) % 140)) * 1_000_000,
          siteId: parent.id,
        };
      }),
    );
    await tx.insert(customer).values(CUSTOMERS);
  });
  console.log("Demo data created");
}

async function main() {
  const { db } = await import("./client");
  await seedAdmin(db);
  await db.insert(province).values(PROVINCES.map((name) => ({ name }))).onConflictDoNothing();
  await seedDemo(db);
  console.log("Seed done");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
