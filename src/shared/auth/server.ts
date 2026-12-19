import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";

import { account, officer, session, verification } from "@/modules/officer/schema";
import { db } from "@/shared/db/client";
import { env } from "@/shared/env";

function createAuth() {
  return betterAuth({
    secret: env().BETTER_AUTH_SECRET,
    baseURL: env().BETTER_AUTH_URL,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: officer, session, account, verification },
    }),
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8 },
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "AGENT", input: false },
        phone: { type: "string", required: false },
        address: { type: "string", required: false },
      },
    },
    plugins: [nextCookies()],
  });
}

let cached: ReturnType<typeof createAuth> | undefined;

/** Lazily created so `next build` does not need runtime secrets. */
export function auth(): ReturnType<typeof createAuth> {
  cached ??= createAuth();
  return cached;
}
