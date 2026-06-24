import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@operacao.com";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Admin já existe, pulando seed.");
    return;
  }

  const password = await bcrypt.hash("Admin@123", 12);
  await prisma.user.create({
    data: { name: "Administrador", email, password, role: "MANAGER" },
  });

  console.log("✓ Usuário admin criado: admin@operacao.com / Admin@123");
  console.log("  ⚠ Altere a senha após o primeiro acesso!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
