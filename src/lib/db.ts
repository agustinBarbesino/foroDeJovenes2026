import { createRequire } from "node:module";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** Los tests generan un cliente SQLite aparte (ver `prisma/schema.test.prisma`). */
function crearClienteSqliteDeTests(): PrismaClient {
  const requireLocal = createRequire(path.join(process.cwd(), "package.json"));
  try {
    const { PrismaClient: PrismaClientSqlite } = requireLocal(
      "./src/generated/prisma-sqlite",
    ) as { PrismaClient: new () => PrismaClient };
    return new PrismaClientSqlite() as unknown as PrismaClient;
  } catch {
    throw new Error(
      "No se encontró el cliente SQLite de tests. Ejecutá `npm test` o `npx prisma generate --schema prisma/schema.test.prisma`.",
    );
  }
}

/**
 * Crea un cliente Prisma.
 * - Runtime (Vercel): usa `DATABASE_URL_POOLED` y cae a `DATABASE_URL`.
 * - Migraciones/seed: pasar `{ pooled: false }` para forzar la conexión directa.
 * - Tests: si `DATABASE_URL` empieza con `file:`, usa el cliente SQLite aislado.
 */
export function crearClientePrisma({ pooled = true }: { pooled?: boolean } = {}): PrismaClient {
  if (process.env.DATABASE_URL?.startsWith("file:")) {
    return crearClienteSqliteDeTests();
  }

  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    datasources: {
      db: {
        url: pooled
          ? process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL
          : process.env.DATABASE_URL,
      },
    },
  });
}

let clienteLocal: PrismaClient | undefined;

function getCliente(): PrismaClient {
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma ??= crearClientePrisma();
    return globalForPrisma.prisma;
  }
  clienteLocal ??= crearClientePrisma();
  return clienteLocal;
}

/**
 * Cliente perezoso: no se conecta al importar el módulo, así el build no
 * necesita `DATABASE_URL`. La conexión se crea en la primera consulta.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const cliente = getCliente();
    const value = Reflect.get(cliente, prop, cliente);
    return typeof value === "function" ? value.bind(cliente) : value;
  },
  has(_target, prop) {
    return prop in getCliente();
  },
});
