import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Category, Status } from "@prisma/client";
import { NextResponse } from "next/server";

async function canAccessClient(userId: string, role: string, clientId: string) {
  if (["MANAGER", "N2", "N3", "RELACIONAMENTO"].includes(role)) return true;
  const link = await db.userClient.findUnique({
    where: { userId_clientId: { userId, clientId } },
  });
  return !!link;
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canAccessClient(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") as Category | null;
  const status = searchParams.get("status") as Status | null;
  const order = searchParams.get("order") === "asc" ? "asc" : "desc";

  const issues = await db.issue.findMany({
    where: {
      clientId: params.id,
      ...(category ? { category } : {}),
      ...(status ? { status } : {}),
    },
    include: {
      updates: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { author: { select: { name: true } } },
      },
      _count: { select: { updates: true } },
      linkedIssue: { select: { id: true, title: true, category: true, status: true } },
      linkedBy: { select: { id: true, title: true, category: true, status: true } },
    },
    orderBy: { createdAt: order },
  });

  return NextResponse.json(issues);
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = await canAccessClient(session.user.id, session.user.role, params.id);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { category, title, description } = await req.json();
  if (!category || !title) {
    return NextResponse.json({ error: "Categoria e título são obrigatórios" }, { status: 400 });
  }

  const issue = await db.issue.create({
    data: { clientId: params.id, category, title, description: description?.trim() || null },
  });

  return NextResponse.json(issue, { status: 201 });
}
