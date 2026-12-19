import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(16),
  BETTER_AUTH_URL: z.string().url(),
  S3_ENDPOINT: z.string().url(),
  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  S3_PUBLIC_URL: z.string().url(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Public origin used for absolute URLs (metadata, sitemap). Read alone so builds need no secrets. */
export function siteUrl(): string {
  return z.string().url().default("http://localhost:3000").parse(process.env.SITE_URL || undefined);
}

/** Validated environment, parsed lazily so `next build` doesn't need secrets. */
export function env(): Env {
  cached ??= schema.parse(process.env);
  return cached;
}
