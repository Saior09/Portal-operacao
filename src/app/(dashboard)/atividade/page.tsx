import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import ActivityFeed from "./ActivityFeed";

const FULL_ACCESS_ROLES = ["MANAGER", "N2", "N3", "RELACIONAMENTO"];
const CATEGORIES = ["INFRASTRUCTURE", "N2", "MONITORING", "RTC"] as const;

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

  const [infrastructure, n2, monitoring, rtc] = await Promise.all(
    CATEGORIES.map((category) =>
      db.issueUpdate.findMany({
        where: {
          issue: {
            category,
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

  function serialize(updates: typeof infrastructure) {
    return updates.map((u) => ({
      id: u.id,
      title: u.title,
      description: u.description,
      createdAt: u.createdAt.toISOString(),
      author: u.author,
      issue: u.issue,
    }));
  }

  return (
    <ActivityFeed
      feeds={{
        INFRASTRUCTURE: serialize(infrastructure),
        N2: serialize(n2),
        MONITORING: serialize(monitoring),
        RTC: serialize(rtc),
      }}
    />
  );
}
