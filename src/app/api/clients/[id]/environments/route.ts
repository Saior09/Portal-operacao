import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

async function canAccessClient(userId: string, role: string, clientId: string) {
  if (["MANAGER", "N2", "N3", "RELACIONAMENTO"].includes(role)) return true;
  const link = await db.userClient.findUnique({
    where: { userId_clientId: { userId, clientId } },
  });
  return !!link;
}

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canAccessClient(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const environments = await db.environment.findMany({
    where: { clientId: params.id },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(environments);
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canAccessClient(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { name, version } = await req.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "Nome do ambiente é obrigatório" }, { status: 400 });
  }

  const environment = await db.environment.create({
    data: {
      clientId: params.id,
      name: name.trim(),
      version: version?.trim() || null,
    },
  });

  return NextResponse.json(environment, { status: 201 });
}
