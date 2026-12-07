import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  __oraclePrisma?: PrismaClient;
};

export const prisma: PrismaClient =
  globalForPrisma.__oraclePrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__oraclePrisma = prisma;
}

export * from "@prisma/client";
