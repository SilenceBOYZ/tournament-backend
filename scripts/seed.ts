// Creates (or updates) the organizer account:  pnpm seed -- you@example.com 'Password123' 'Your Name'
import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/modules/auth/auth.service";

const [email = "admin@fiba.local", password = "ChangeMe123!", name = "Organizer"] = process.argv.slice(2).filter((a) => a !== "--");

async function main() {
  const prisma = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" }) });
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: { passwordHash, name },
    create: { email: email.toLowerCase(), passwordHash, name },
  });
  console.log(`Organizer ready: ${user.email} (${user.id})`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
