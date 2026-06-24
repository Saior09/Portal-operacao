import { auth } from "@/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink } from "lucide-react";

async function getClients(userId: string, role: string) {
  if (["MANAGER", "N2", "N3", "RELACIONAMENTO"].includes(role)) {
    return db.client.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            issues: { where: { status: "PENDING" } },
          },
        },
      },
    });
  }

  const userClients = await db.userClient.findMany({
    where: { userId },
    include: {
      client: {
        include: {
          _count: {
            select: { issues: { where: { status: "PENDING" } } },
          },
        },
      },
    },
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
          {clients.map((client) => (
            <Link key={client.id} href={`/clientes/${client.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg">{client.name}</CardTitle>
                    {client._count.issues > 0 && (
                      <Badge variant="destructive" className="shrink-0">
                        {client._count.issues} pendente{client._count.issues !== 1 ? "s" : ""}
                      </Badge>
                    )}
                    {client._count.issues === 0 && (
                      <Badge variant="secondary" className="shrink-0">Em dia</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {client.grafanaUrl && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <ExternalLink className="h-3 w-3" />
                      <span>Grafana disponível</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
