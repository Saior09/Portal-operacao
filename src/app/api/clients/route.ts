import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isManager = session.user.role === "MANAGER";

  if (isManager) {
    const clients = await db.client.findMany({ orderBy: { name: "asc" } });
    return NextResponse.json(clients);
  }

  const userClients = await db.userClient.findMany({
    where: { userId: session.user.id },
    include: { client: true },
    orderBy: { client: { name: "asc" } },
  });

  return NextResponse.json(userClients.map((uc) => uc.client));
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { name, zabbixUrl } = await req.json();
  if (!name) return NextResponse.json({ error: "Nome é obrigatório" }, { status: 400 });

  const client = await db.client.create({ data: { name, zabbixUrl } });
  return NextResponse.json(client, { status: 201 });
}
