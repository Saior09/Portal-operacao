import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";
import type { Category } from "@prisma/client";
import ActivityFeed, { FeedUpdate } from "./ActivityFeed";

const FULL_ACCESS_ROLES = ["MANAGER", "N2", "N3", "RELACIONAMENTO"];

export default async function AtividadePage() {
  const session = await auth();
  if (!session) redirect("/login");

  const isFullAccess = FULL_ACCESS_ROLES.includes(session.user.role);

  let clientIdFilter: string[] | undefined;

  if (!isFullAccess) {
    const userClients = await db.userClient.findMany({
      where: { userId: session.user.id },
      select: { clientId: true },
    });
    clientIdFilter = userClients.map((uc) => uc.clientId);
  }

  const results = await Promise.all(
    CATEGORIES.map((cat) =>
      db.issueUpdate.findMany({
        where: {
          issue: {
            category: cat.key as Category,
            ...(clientIdFilter ? { clientId: { in: clientIdFilter } } : {}),
          },
        },
        include: {
          author: { select: { name: true } },
          issue: {
            select: {
              id: true,
              title: true,
              status: true,
              client: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      })
    )
  );

  const feeds: Record<string, FeedUpdate[]> = Object.fromEntries(
    CATEGORIES.map((cat, i) => [
      cat.key,
      results[i].map((u) => ({
        id: u.id,
        title: u.title,
        description: u.description,
        createdAt: u.createdAt.toISOString(),
        author: u.author,
        issue: u.issue,
      })),
    ])
  );

  return <ActivityFeed feeds={feeds} />;
}
