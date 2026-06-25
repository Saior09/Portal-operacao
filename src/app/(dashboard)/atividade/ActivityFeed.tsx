"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { CheckCircle2, Clock, User } from "lucide-react";

interface FeedUpdate {
  id: string;
  title: string;
  description?: string | null;
  createdAt: string;
  author: { name: string };
  issue: {
    id: string;
    title: string;
    status: string;
    client: { id: string; name: string };
  };
}

interface Props {
  feeds: {
    INFRASTRUCTURE: FeedUpdate[];
    N2: FeedUpdate[];
    MONITORING: FeedUpdate[];
    RTC: FeedUpdate[];
  };
}

const CATEGORIES = [
  { key: "INFRASTRUCTURE" as const, label: "Infraestrutura" },
  { key: "N2" as const, label: "Chamados N2" },
  { key: "MONITORING" as const, label: "Monitoramento" },
  { key: "RTC" as const, label: "RTC" },
];

function timeAgo(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(ms / 60000);
  const hours = Math.floor(ms / 3600000);
  const days = Math.floor(ms / 86400000);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);

  if (months >= 1) return `${months} ${months === 1 ? "mês" : "meses"} atrás`;
  if (weeks >= 1) return `${weeks} sem. atrás`;
  if (days >= 1) return `${days}d atrás`;
  if (hours >= 1) return `${hours}h atrás`;
  if (mins >= 1) return `${mins}min atrás`;
  return "agora mesmo";
}

function FeedItem({ upd }: { upd: FeedUpdate }) {
  return (
    <Card>
      <CardContent className="py-3 px-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 shrink-0">
            {upd.issue.status === "RESOLVED"
              ? <CheckCircle2 className="h-4 w-4 text-green-500" />
              : upd.issue.status === "WAITING_CLIENT"
              ? <User className="h-4 w-4 text-blue-500" />
              : <Clock className="h-4 w-4 text-amber-500" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap mb-1">
              <Link
                href={`/clientes/${upd.issue.client.id}`}
                className="text-xs font-semibold text-primary hover:underline"
              >
                {upd.issue.client.name}
              </Link>
              <span className="text-xs text-muted-foreground">·</span>
              <span className="text-xs text-muted-foreground truncate max-w-[220px]">
                {upd.issue.title}
              </span>
            </div>
            <p className="text-sm font-medium">{upd.title}</p>
            {upd.description && (
              <p className="text-sm text-muted-foreground mt-0.5 break-words whitespace-pre-wrap">
                {upd.description}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1.5 opacity-70">
              {upd.author.name} · {timeAgo(upd.createdAt)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ActivityFeed({ feeds }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Últimas Atualizações</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Atividade recente em todos os clientes
        </p>
      </div>

      <Tabs defaultValue="INFRASTRUCTURE">
        <TabsList className="h-auto flex-wrap">
          {CATEGORIES.map((cat) => {
            const count = feeds[cat.key].length;
            return (
              <TabsTrigger key={cat.key} value={cat.key} className="gap-1.5">
                {cat.label}
                {count > 0 && (
                  <Badge
                    variant="secondary"
                    className="h-4 px-1.5 text-[10px]"
                  >
                    {count}
                  </Badge>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {CATEGORIES.map((cat) => (
          <TabsContent key={cat.key} value={cat.key} className="mt-4 space-y-3">
            {feeds[cat.key].length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm border rounded-lg">
                Nenhuma atualização registrada ainda.
              </div>
            ) : (
              feeds[cat.key].map((upd) => (
                <FeedItem key={upd.id} upd={upd} />
              ))
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
