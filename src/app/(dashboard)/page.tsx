import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Status } from "@prisma/client";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink } from "lucide-react";

const OPEN_STATUSES: Status[] = ["PENDING", "WAITING_CLIENT"];

async function getClients(userId: string, role: string) {
  const issueInclude = {
    issues: {
      where: { status: { in: OPEN_STATUSES } },
      select: { status: true },
    },
    environments: {
      orderBy: { createdAt: "asc" as const },
      select: { id: true, name: true, version: true },
    },
  };

  if (["MANAGER", "N2", "N3", "RELACIONAMENTO"].includes(role)) {
    return db.client.findMany({ orderBy: { name: "asc" }, include: issueInclude });
  }

  const userClients = await db.userClient.findMany({
    where: { userId },
    include: { client: { include: issueInclude } },
    orderBy: { client: { name: "asc" } },
  });

  return userClients.map((uc) => uc.client);
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session) return null;

  const clients = await getClients(session.user.id, session.user.role);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Meus Clientes</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Visão geral de todos os clientes e pendências
        </p>
      </div>

      {clients.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhum cliente atribuído. Contate o gestor para configurar seu acesso.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((client) => {
            const pendingCount = client.issues.filter((i) => i.status === "PENDING").length;
            const waitingCount = client.issues.filter((i) => i.status === "WAITING_CLIENT").length;
            const allClear = pendingCount === 0 && waitingCount === 0;

            return (
              <Link key={client.id} href={`/clientes/${client.id}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <CardTitle className="text-lg">{client.name}</CardTitle>
                      <div className="flex gap-1.5 flex-wrap">
                        {pendingCount > 0 && (
                          <Badge variant="destructive" className="shrink-0">
                            {pendingCount} pendente{pendingCount !== 1 ? "s" : ""}
                          </Badge>
                        )}
                        {waitingCount > 0 && (
                          <Badge className="shrink-0 bg-blue-500 hover:bg-blue-500 text-white border-0">
                            {waitingCount} c/ cliente
                          </Badge>
                        )}
                        {allClear && (
                          <Badge variant="secondary" className="shrink-0">Em dia</Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {client.environments.length > 0 && (
                      <div className="flex gap-1.5 flex-wrap">
                        {client.environments.map((env) => (
                          <Badge key={env.id} variant="outline" className="text-[10px] font-normal gap-1 h-5">
                            <span className="font-medium">{env.name}</span>
                            {env.version && <span className="text-muted-foreground">{env.version}</span>}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {client.grafanaUrl && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <ExternalLink className="h-3 w-3" />
                        <span>Grafana disponível</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
