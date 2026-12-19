import "dotenv/config";

async function main() {
  const { ensureBucket } = await import("./s3");
  await ensureBucket();
  console.log("Bucket ready.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
