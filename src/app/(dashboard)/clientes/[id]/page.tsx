import { auth } from "@/auth";
import { db } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import ClientPage from "./ClientPage";

interface Props {
  params: { id: string };
}

export default async function ClienteDetailPage({ params }: Props) {
  const session = await auth();
  if (!session) redirect("/login");

  const isManager = session.user.role === "MANAGER";

  if (!isManager) {
    const link = await db.userClient.findUnique({
      where: { userId_clientId: { userId: session.user.id, clientId: params.id } },
    });
    if (!link) notFound();
  }

  const client = await db.client.findUnique({ where: { id: params.id } });
  if (!client) notFound();

  return (
    <ClientPage
      clientId={client.id}
      clientName={client.name}
      zabbixUrl={client.zabbixUrl}
    />
  );
}
