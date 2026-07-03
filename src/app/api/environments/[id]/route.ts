import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

async function canAccess(userId: string, role: string, envId: string) {
  const env = await db.environment.findUnique({
    where: { id: envId },
    select: { clientId: true },
  });
  if (!env) return false;
  if (["MANAGER", "N2", "N3", "RELACIONAMENTO"].includes(role)) return true;
  const link = await db.userClient.findUnique({
    where: { userId_clientId: { userId, clientId: env.clientId } },
  });
  return !!link;
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canAccess(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { name, version } = await req.json();
  const environment = await db.environment.update({
    where: { id: params.id },
    data: {
      ...(name !== undefined && { name: name.trim() }),
      ...(version !== undefined && { version: version?.trim() || null }),
    },
  });

  return NextResponse.json(environment);
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canAccess(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await db.environment.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
