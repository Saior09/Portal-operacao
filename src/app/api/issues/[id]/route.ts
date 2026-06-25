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

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canAccessIssue(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { title, description, status } = await req.json();
  const issue = await db.issue.update({
    where: { id: params.id },
    data: {
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description: description?.trim() || null }),
      ...(status !== undefined && {
        status,
        waitingSince: status === "WAITING_CLIENT" ? new Date() : null,
      }),
    },
  });
  return NextResponse.json(issue);
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canAccessIssue(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  await db.issue.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
