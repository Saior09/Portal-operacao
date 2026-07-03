import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

const STALE_DAYS = 10;
const FULL_ACCESS_ROLES = ["MANAGER", "N2", "N3", "RELACIONAMENTO"];

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let clientIdFilter: string[] | undefined;
  if (!FULL_ACCESS_ROLES.includes(session.user.role)) {
    const userClients = await db.userClient.findMany({
      where: { userId: session.user.id },
      select: { clientId: true },
    });
    clientIdFilter = userClients.map((uc) => uc.clientId);
  }

  const issues = await db.issue.findMany({
    where: {
      status: "PENDING",
      ...(clientIdFilter ? { clientId: { in: clientIdFilter } } : {}),
    },
    include: {
      client: { select: { id: true, name: true } },
      updates: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { createdAt: true },
      },
    },
  });

  const cutoff = Date.now() - STALE_DAYS * 86400000;

  const stale = issues
    .map((issue) => {
      const lastActivity = issue.updates[0]?.createdAt ?? issue.createdAt;
      return {
        id: issue.id,
        title: issue.title,
        category: issue.category,
        clientId: issue.client.id,
        clientName: issue.client.name,
        lastActivity: lastActivity.toISOString(),
        daysStale: Math.floor((Date.now() - lastActivity.getTime()) / 86400000),
      };
    })
    .filter((i) => new Date(i.lastActivity).getTime() < cutoff)
    .sort((a, b) => b.daysStale - a.daysStale);

  return NextResponse.json(stale);
}
