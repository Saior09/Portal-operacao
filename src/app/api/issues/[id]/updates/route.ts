import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

async function canAccessIssue(userId: string, role: string, issueId: string) {
  if (["MANAGER", "N2", "N3", "RELACIONAMENTO"].includes(role)) return true;
  const issue = await db.issue.findUnique({ where: { id: issueId } });
  if (!issue) return false;
  const link = await db.userClient.findUnique({
    where: { userId_clientId: { userId, clientId: issue.clientId } },
  });
  return !!link;
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canAccessIssue(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const updates = await db.issueUpdate.findMany({
    where: { issueId: params.id },
    include: { author: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(updates);
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canAccessIssue(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { title, description } = await req.json();
  if (!title?.trim()) {
    return NextResponse.json({ error: "Título é obrigatório" }, { status: 400 });
  }

  const update = await db.issueUpdate.create({
    data: {
      issueId: params.id,
      title: title.trim(),
      description: description?.trim() || null,
      authorId: session.user.id,
    },
    include: { author: { select: { name: true } } },
  });

  return NextResponse.json(update, { status: 201 });
}
