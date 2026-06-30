"use client";

import { useState, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, ExternalLink, Search, Link2 } from "lucide-react";
import IssueCard, { Issue } from "@/components/IssueCard";
import AddIssueDialog from "@/components/AddIssueDialog";

const CATEGORIES = [
  { key: "INFRASTRUCTURE", label: "Infraestrutura" },
  { key: "N2", label: "Chamados N2" },
  { key: "MONITORING", label: "Monitoramento" },
  { key: "RTC", label: "RTC" },
  { key: "SOB_DEMANDA", label: "Sob Demanda" },
] as const;

type CategoryKey = (typeof CATEGORIES)[number]["key"];

interface Props {
  clientId: string;
  clientName: string;
  grafanaUrl?: string | null;
}

type CategoryCounts = Record<string, { pending: number; waiting: number }>;

const VALID_CATEGORIES = CATEGORIES.map((c) => c.key) as string[];

export default function ClientPage({ clientId, clientName, grafanaUrl }: Props) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<CategoryKey>("INFRASTRUCTURE");
  const [linkedFilter, setLinkedFilter] = useState(false);

  useEffect(() => {
    const cat = searchParams.get("category");
    const linked = searchParams.get("linked");
    if (cat && VALID_CATEGORIES.includes(cat)) setActiveTab(cat as CategoryKey);
    if (linked === "true") setLinkedFilter(true);
  }, [searchParams]);

  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [order, setOrder] = useState<string>("desc");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddIssue, setShowAddIssue] = useState(false);
  const [categoryCounts, setCategoryCounts] = useState<CategoryCounts>({});

  const fetchCategoryCounts = useCallback(async () => {
    const res = await fetch(`/api/clients/${clientId}/issues`);
    if (!res.ok) return;
    const data: Issue[] = await res.json();
    const counts: CategoryCounts = {};
    for (const issue of data) {
      if (!counts[issue.category]) counts[issue.category] = { pending: 0, waiting: 0 };
      if (issue.status === "PENDING") counts[issue.category].pending++;
      if (issue.status === "WAITING_CLIENT") counts[issue.category].waiting++;
    }
    setCategoryCounts(counts);
  }, [clientId]);

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ category: activeTab, order });
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    const res = await fetch(`/api/clients/${clientId}/issues?${params}`);
    const data = await res.json();
    setIssues(data);
    setLoading(false);
  }, [clientId, activeTab, statusFilter, order]);

  useEffect(() => { fetchCategoryCounts(); }, [fetchCategoryCounts]);
  useEffect(() => { fetchIssues(); }, [fetchIssues]);

  const q = searchQuery.trim().toLowerCase();
  const filteredIssues = issues
    .filter((i) => !linkedFilter || (i.linkedIssue || i.linkedBy))
    .filter((i) =>
      !q || i.title.toLowerCase().includes(q) || (i.description ?? "").toLowerCase().includes(q)
    );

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

      <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as CategoryKey); setSearchQuery(""); }}>
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <TabsList className="h-auto flex-wrap">
            {CATEGORIES.map((cat) => {
              const pendingCount = categoryCounts[cat.key]?.pending ?? 0;
              const waitingCount = categoryCounts[cat.key]?.waiting ?? 0;
              return (
                <TabsTrigger key={cat.key} value={cat.key} className="gap-1.5">
                  {cat.label}
                  {pendingCount > 0 && (
                    <Badge
                      variant="destructive"
                      className="h-4 w-4 p-0 flex items-center justify-center text-[10px] rounded-full"
                    >
                      {pendingCount}
                    </Badge>
                  )}
                  {waitingCount > 0 && (
                    <Badge className="h-4 w-4 p-0 flex items-center justify-center text-[10px] rounded-full bg-blue-500 hover:bg-blue-500 text-white border-0">
                      {waitingCount}
                    </Badge>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>

          <div className="flex gap-2 flex-wrap items-center">
            <Button
              variant={linkedFilter ? "default" : "outline"}
              size="sm"
              className="h-8 text-xs"
              onClick={() => setLinkedFilter((v) => !v)}
            >
              <Link2 className="h-3.5 w-3.5 mr-1.5" />
              Vinculados
            </Button>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos</SelectItem>
                <SelectItem value="PENDING">Pendentes</SelectItem>
                <SelectItem value="WAITING_CLIENT">Aguardando cliente</SelectItem>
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
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por título ou descrição..."
                  className="pl-8 h-8 text-xs"
                />
              </div>
              <Button size="sm" onClick={() => setShowAddIssue(true)} className="h-8 shrink-0">
                <Plus className="h-4 w-4 mr-1" />
                Novo item
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              {loading
                ? "Carregando..."
                : q
                ? `${filteredIssues.length} resultado(s) para "${searchQuery}"`
                : `${filteredIssues.length} item(s)${linkedFilter ? " vinculados" : ""}`}
            </p>

            {!loading && filteredIssues.length === 0 && (
              <div className="text-center py-12 text-muted-foreground text-sm border rounded-lg">
                {linkedFilter
                  ? "Nenhum item vinculado nesta categoria."
                  : q
                  ? "Nenhum resultado encontrado para esta busca."
                  : "Nenhum item encontrado para este filtro."}
              </div>
            )}

            {filteredIssues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                onRefresh={() => { fetchIssues(); fetchCategoryCounts(); }}
              />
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
          fetchCategoryCounts();
        }}
      />
    </div>
  );
}
