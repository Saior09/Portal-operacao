import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

async function canModify(userId: string, role: string, updateId: string) {
  const update = await db.issueUpdate.findUnique({ where: { id: updateId } });
  if (!update) return false;
  if (role === "MANAGER") return true;
  return update.authorId === userId;
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canModify(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { title, description } = await req.json();
  const update = await db.issueUpdate.update({
    where: { id: params.id },
    data: {
      ...(title !== undefined && { title: title.trim() }),
      ...(description !== undefined && { description: description?.trim() || null }),
    },
    include: { author: { select: { name: true } } },
  });

  return NextResponse.json(update);
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canModify(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await db.issueUpdate.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
