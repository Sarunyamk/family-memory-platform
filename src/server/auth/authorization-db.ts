import type { Prisma, PrismaClient } from "@/generated/prisma/client";

export type AuthorizationDb = PrismaClient | Prisma.TransactionClient;
