import { ensureDatabaseReady } from "../src/lib/db";
import { seedDatabase } from "../src/lib/seed-data";

async function main() {
  const prisma = await ensureDatabaseReady();
  await seedDatabase(prisma);
  console.log("AVAX HUB database seeded successfully.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  });
