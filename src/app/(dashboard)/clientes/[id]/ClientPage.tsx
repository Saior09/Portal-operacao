"use client";

import { useState, useCallback, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, ExternalLink } from "lucide-react";
import IssueCard, { Issue } from "@/components/IssueCard";
import AddIssueDialog from "@/components/AddIssueDialog";

const CATEGORIES = [
  { key: "INFRASTRUCTURE", label: "Infraestrutura" },
  { key: "N2", label: "Chamados N2" },
  { key: "MONITORING", label: "Monitoramento" },
  { key: "RTC", label: "RTC" },
] as const;

type CategoryKey = (typeof CATEGORIES)[number]["key"];

interface Props {
  clientId: string;
  clientName: string;
  grafanaUrl?: string | null;
}

export default function ClientPage({ clientId, clientName, grafanaUrl }: Props) {
  const [activeTab, setActiveTab] = useState<CategoryKey>("INFRASTRUCTURE");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [order, setOrder] = useState<string>("desc");
  const [showAddIssue, setShowAddIssue] = useState(false);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ category: activeTab, order });
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    const res = await fetch(`/api/clients/${clientId}/issues?${params}`);
    const data = await res.json();
    setIssues(data);
    setLoading(false);
  }, [clientId, activeTab, statusFilter, order]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{clientName}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Status geral de operação</p>
        </div>
        {grafanaUrl && (
          <Button variant="outline" size="sm" asChild>
            <a href={grafanaUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" />
              Abrir Grafana
            </a>
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as CategoryKey)}>
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <TabsList className="h-auto flex-wrap">
            {CATEGORIES.map((cat) => {
              const count = issues.filter(
                (i) => i.category === cat.key && i.status === "PENDING"
              ).length;
              return (
                <TabsTrigger key={cat.key} value={cat.key} className="gap-1.5">
                  {cat.label}
                  {count > 0 && (
                    <Badge
                      variant="destructive"
                      className="h-4 w-4 p-0 flex items-center justify-center text-[10px] rounded-full"
                    >
                      {count}
                    </Badge>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>

          <div className="flex gap-2 flex-wrap">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos</SelectItem>
                <SelectItem value="PENDING">Pendentes</SelectItem>
                <SelectItem value="RESOLVED">Resolvidos</SelectItem>
              </SelectContent>
            </Select>

            <Select value={order} onValueChange={setOrder}>
              <SelectTrigger className="h-8 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">Mais recentes</SelectItem>
                <SelectItem value="asc">Mais antigos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {CATEGORIES.map((cat) => (
          <TabsContent key={cat.key} value={cat.key} className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {loading ? "Carregando..." : `${issues.length} item(s)`}
              </p>
              <Button
                size="sm"
                onClick={() => setShowAddIssue(true)}
                className="h-8"
              >
                <Plus className="h-4 w-4 mr-1" />
                Novo item
              </Button>
            </div>

            {!loading && issues.length === 0 && (
              <div className="text-center py-12 text-muted-foreground text-sm border rounded-lg">
                Nenhum item encontrado para este filtro.
              </div>
            )}

            {issues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} onRefresh={fetchIssues} />
            ))}
          </TabsContent>
        ))}
      </Tabs>

      <AddIssueDialog
        open={showAddIssue}
        onClose={() => setShowAddIssue(false)}
        clientId={clientId}
        category={activeTab}
        onSuccess={() => {
          setShowAddIssue(false);
          fetchIssues();
        }}
      />
    </div>
  );
}
