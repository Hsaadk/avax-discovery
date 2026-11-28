import { PrismaClient } from "@prisma/client";
import { PGlite } from "@electric-sql/pglite";
import { createPGliteAdapterFactory } from "./pglite-adapter";
import path from "path";
import fs from "fs";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pglite?: PGlite;
  pgliteReady?: Promise<void>;
};

const DDL_STATEMENTS = `
CREATE TABLE IF NOT EXISTS "User" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "displayName" TEXT NOT NULL,
  "avatarUrl" TEXT,
  "role" TEXT NOT NULL DEFAULT 'USER',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Category" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "slug" TEXT NOT NULL UNIQUE,
  "description" TEXT NOT NULL,
  "icon" TEXT NOT NULL DEFAULT 'Layers',
  "sortOrder" INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "Network" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "chainId" INTEGER NOT NULL UNIQUE,
  "rpcUrl" TEXT NOT NULL,
  "explorerUrl" TEXT NOT NULL,
  "currencySymbol" TEXT NOT NULL DEFAULT 'AVAX',
  "isTestnet" BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS "Project" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "tagline" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "logoUrl" TEXT,
  "bannerUrl" TEXT,
  "website" TEXT NOT NULL,
  "documentationUrl" TEXT,
  "twitterUrl" TEXT,
  "discordUrl" TEXT,
  "telegramUrl" TEXT,
  "githubUrl" TEXT,
  "categoryId" TEXT NOT NULL REFERENCES "Category"("id"),
  "projectType" TEXT NOT NULL DEFAULT 'DAPP',
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "verificationStatus" TEXT NOT NULL DEFAULT 'LISTED',
  "auditLinks" TEXT,
  "contractSourceNote" TEXT,
  "featured" BOOLEAN NOT NULL DEFAULT false,
  "lastReviewedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "ProjectNetwork" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "projectId" TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE,
  "networkId" TEXT NOT NULL REFERENCES "Network"("id") ON DELETE CASCADE,
  UNIQUE("projectId", "networkId")
);

CREATE TABLE IF NOT EXISTS "Contract" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "projectId" TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE,
  "networkId" TEXT NOT NULL REFERENCES "Network"("id") ON DELETE CASCADE,
  "label" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "contractType" TEXT NOT NULL DEFAULT 'SMART_CONTRACT',
  "verificationStatus" TEXT NOT NULL DEFAULT 'LISTED',
  "sourceUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("networkId", "address")
);

CREATE TABLE IF NOT EXISTS "ProjectSubmission" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "projectName" TEXT NOT NULL,
  "logoUrl" TEXT,
  "tagline" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "website" TEXT NOT NULL,
  "documentationUrl" TEXT,
  "twitterUrl" TEXT,
  "discordUrl" TEXT,
  "telegramUrl" TEXT,
  "githubUrl" TEXT,
  "contactEmail" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL REFERENCES "Category"("id"),
  "networkId" TEXT NOT NULL REFERENCES "Network"("id"),
  "contractAddresses" TEXT,
  "auditLinks" TEXT,
  "submissionStatus" TEXT NOT NULL DEFAULT 'PENDING',
  "reviewNotes" TEXT,
  "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS "TokenCache" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "address" TEXT NOT NULL,
  "networkId" TEXT NOT NULL REFERENCES "Network"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "symbol" TEXT NOT NULL,
  "decimals" INTEGER NOT NULL DEFAULT 18,
  "logoUrl" TEXT,
  "coingeckoId" TEXT,
  "website" TEXT,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("networkId", "address")
);

CREATE TABLE IF NOT EXISTS "NftCollection" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "description" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "logoUrl" TEXT,
  "bannerUrl" TEXT,
  "creatorName" TEXT,
  "contractAddress" TEXT NOT NULL,
  "networkId" TEXT NOT NULL REFERENCES "Network"("id") ON DELETE CASCADE,
  "totalSupply" INTEGER,
  "website" TEXT,
  "marketplaceUrl" TEXT,
  "twitterUrl" TEXT,
  "verificationStatus" TEXT NOT NULL DEFAULT 'LISTED',
  "lastReviewedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Favorite" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("userId", "entityType", "entityId")
);

CREATE TABLE IF NOT EXISTS "AdminAuditLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "adminUserId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "action" TEXT NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "details" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`;

function shouldUseLocalPglite(): boolean {
  if (process.env.USE_LOCAL_PGLITE === "true") return true;
  if (!process.env.DATABASE_URL) return true;
  return false;
}

export function getPrismaClient(): PrismaClient {
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma;
  }

  if (shouldUseLocalPglite()) {
    const dataDir = process.env.VERCEL
      ? path.join("/tmp", "avax-hub-pgdata")
      : path.join(process.cwd(), "prisma", "pgdata");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const pglite = globalForPrisma.pglite ?? new PGlite(dataDir);
    globalForPrisma.pglite = pglite;
    const adapter = createPGliteAdapterFactory(pglite);
    globalForPrisma.prisma = new PrismaClient({ adapter });
    return globalForPrisma.prisma;
  }

  globalForPrisma.prisma = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
  return globalForPrisma.prisma;
}

export async function ensureDatabaseReady(): Promise<PrismaClient> {
  const prisma = getPrismaClient();

  if (shouldUseLocalPglite()) {
    if (!globalForPrisma.pgliteReady) {
      globalForPrisma.pgliteReady = (async () => {
        const pglite = globalForPrisma.pglite!;
        await pglite.waitReady;
        await pglite.exec(DDL_STATEMENTS);
        const categoryCount = await prisma.category.count();
        if (categoryCount === 0) {
          const { seedDatabase } = await import("./seed-data");
          await seedDatabase(prisma);
        }
      })();
    }
    await globalForPrisma.pgliteReady;
  }

  return prisma;
}
