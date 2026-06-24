import { auth } from "@/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import AdminPanel from "./AdminPanel";

export default async function AdminPage() {
  const session = await auth();
  if (!session || session.user.role !== "MANAGER") notFound();

  const [users, clients] = await Promise.all([
    db.user.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        clients: { include: { client: { select: { id: true, name: true } } } },
      },
    }),
    db.client.findMany({ orderBy: { name: "asc" } }),
  ]);

  return <AdminPanel initialUsers={users} initialClients={clients} />;
}
