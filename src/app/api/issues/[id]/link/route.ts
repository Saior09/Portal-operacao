import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { targetId } = await req.json();
  if (!targetId || targetId === params.id) {
    return NextResponse.json({ error: "Target inválido" }, { status: 400 });
  }

  const [source, target] = await Promise.all([
    db.issue.findUnique({
      where: { id: params.id },
      select: { clientId: true, linkedIssueId: true, linkedBy: { select: { id: true } } },
    }),
    db.issue.findUnique({
      where: { id: targetId },
      select: { clientId: true, linkedIssueId: true, linkedBy: { select: { id: true } } },
    }),
  ]);

  if (!source || !target) return NextResponse.json({ error: "Item não encontrado" }, { status: 404 });
  if (source.clientId !== target.clientId) {
    return NextResponse.json({ error: "Itens pertencem a clientes diferentes" }, { status: 400 });
  }
  if (source.linkedIssueId || source.linkedBy || target.linkedIssueId || target.linkedBy) {
    return NextResponse.json({ error: "Um dos itens já possui um vínculo" }, { status: 400 });
  }

  await db.$transaction([
    db.issue.update({ where: { id: params.id }, data: { linkedIssueId: targetId } }),
    db.issue.update({ where: { id: targetId }, data: { linkedIssueId: params.id } }),
  ]);

  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const issue = await db.issue.findUnique({
    where: { id: params.id },
    select: {
      linkedIssueId: true,
      linkedBy: { select: { id: true } },
    },
  });

  if (!issue) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const partnerId = issue.linkedIssueId ?? issue.linkedBy?.id;
  if (!partnerId) return NextResponse.json({ ok: true });

  await db.$transaction([
    db.issue.update({ where: { id: params.id }, data: { linkedIssueId: null } }),
    db.issue.update({ where: { id: partnerId }, data: { linkedIssueId: null } }),
  ]);

  return NextResponse.json({ ok: true });
}
