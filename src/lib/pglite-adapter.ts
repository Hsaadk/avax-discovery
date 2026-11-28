import type { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";
import type { Prisma } from "@prisma/client";

type DriverAdapterFactory = NonNullable<Prisma.PrismaClientOptions["adapter"]>;
type DriverAdapter = Awaited<ReturnType<DriverAdapterFactory["connect"]>>;

interface LegacyResult<T> {
  ok: boolean;
  value?: T;
  error?: { message?: string; code?: string };
}

function unwrapLegacy<T>(res: LegacyResult<T>): T {
  if (res && res.ok) {
    return res.value as T;
  }
  const msg = res?.error?.message || "PGlite query error";
  const err = new Error(msg) as Error & { code?: string };
  if (res?.error?.code) err.code = res.error.code;
  throw err;
}

export function createPGliteAdapterFactory(pglite: PGlite): DriverAdapterFactory {
  const legacy = new PrismaPGlite(pglite) as unknown as {
    queryRaw: (q: unknown) => Promise<LegacyResult<unknown>>;
    executeRaw: (q: unknown) => Promise<LegacyResult<number>>;
    startTransaction: () => Promise<
      LegacyResult<{
        options: { usePhantomQuery: boolean };
        queryRaw: (q: unknown) => Promise<LegacyResult<unknown>>;
        executeRaw: (q: unknown) => Promise<LegacyResult<number>>;
        commit: () => Promise<LegacyResult<void>>;
        rollback: () => Promise<LegacyResult<void>>;
      }>
    >;
  };

  const adapter: DriverAdapter = {
    provider: "postgres",
    adapterName: "pglite-prisma6-adapter",
    async queryRaw(query) {
      const res = await legacy.queryRaw(query);
      return unwrapLegacy(res) as Awaited<ReturnType<DriverAdapter["queryRaw"]>>;
    },
    async executeRaw(query) {
      const res = await legacy.executeRaw(query);
      return unwrapLegacy(res);
    },
    async executeScript(script: string) {
      await pglite.exec(script);
    },
    async startTransaction() {
      const txRes = await legacy.startTransaction();
      const tx = unwrapLegacy(txRes);
      return {
        provider: "postgres",
        adapterName: "pglite-prisma6-adapter",
        options: tx.options,
        async queryRaw(query) {
          const r = await tx.queryRaw(query);
          return unwrapLegacy(r) as Awaited<ReturnType<DriverAdapter["queryRaw"]>>;
        },
        async executeRaw(query) {
          const r = await tx.executeRaw(query);
          return unwrapLegacy(r);
        },
        async commit() {
          unwrapLegacy(await tx.commit());
        },
        async rollback() {
          unwrapLegacy(await tx.rollback());
        },
      };
    },
    getConnectionInfo() {
      return { schemaName: "public", supportsRelationJoins: true };
    },
    async dispose() {
      // Keep persistent PGlite instance open across Next.js requests
    },
  };

  return {
    provider: "postgres",
    adapterName: "pglite-prisma6-adapter",
    async connect() {
      await pglite.waitReady;
      return adapter;
    },
  };
}
