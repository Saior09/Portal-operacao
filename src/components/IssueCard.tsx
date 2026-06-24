"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Plus, CheckCircle2, Clock } from "lucide-react";
import AddUpdateDialog from "./AddUpdateDialog";
import EditIssueDialog from "./EditIssueDialog";

export interface IssueUpdate {
  id: string;
  content: string;
  createdAt: string;
  author: { name: string };
}

export interface Issue {
  id: string;
  title: string;
  status: "PENDING" | "RESOLVED";
  category: string;
  createdAt: string;
  updates: IssueUpdate[];
  _count: { updates: number };
}

interface Props {
  issue: Issue;
  onRefresh: () => void;
}

export default function IssueCard({ issue, onRefresh }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [allUpdates, setAllUpdates] = useState<IssueUpdate[] | null>(null);
  const [loadingUpdates, setLoadingUpdates] = useState(false);
  const [showAddUpdate, setShowAddUpdate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const latestUpdate = issue.updates[0];

  async function loadAllUpdates() {
    if (allUpdates) {
      setExpanded(!expanded);
      return;
    }
    setLoadingUpdates(true);
    const res = await fetch(`/api/issues/${issue.id}/updates`);
    const data = await res.json();
    setAllUpdates(data);
    setLoadingUpdates(false);
    setExpanded(true);
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <>
      <Card className={`border-l-4 ${issue.status === "RESOLVED" ? "border-l-green-500" : "border-l-amber-500"}`}>
        <CardHeader className="pb-2 pt-3 px-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {issue.status === "RESOLVED" ? (
                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
              ) : (
                <Clock className="h-4 w-4 text-amber-500 shrink-0" />
              )}
              <button
                onClick={() => setShowEdit(true)}
                className="font-medium text-sm text-left hover:underline truncate"
              >
                {issue.title}
              </button>
            </div>
            <Badge
              variant={issue.status === "RESOLVED" ? "secondary" : "outline"}
              className={`shrink-0 text-xs ${issue.status === "PENDING" ? "border-amber-500 text-amber-600" : ""}`}
            >
              {issue.status === "RESOLVED" ? "Resolvido" : "Pendente"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-3 space-y-2">
          {latestUpdate && (
            <div className="text-sm text-muted-foreground bg-muted/50 rounded px-3 py-2">
              <span className="font-medium text-foreground/80">Última atualização:</span>{" "}
              {latestUpdate.content}
              <div className="text-xs mt-1 opacity-70">
                {latestUpdate.author.name} · {formatDate(latestUpdate.createdAt)}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs px-2"
                onClick={() => setShowAddUpdate(true)}
              >
                <Plus className="h-3 w-3 mr-1" />
                Atualização
              </Button>

              {issue._count.updates > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs px-2"
                  onClick={loadAllUpdates}
                  disabled={loadingUpdates}
                >
                  {loadingUpdates ? (
                    "Carregando..."
                  ) : expanded ? (
                    <><ChevronUp className="h-3 w-3 mr-1" />Ocultar histórico</>
                  ) : (
                    <><ChevronDown className="h-3 w-3 mr-1" />Ver histórico ({issue._count.updates})</>
                  )}
                </Button>
              )}
            </div>

            <span className="text-xs text-muted-foreground">
              {formatDate(issue.createdAt)}
            </span>
          </div>

          {expanded && allUpdates && (
            <div className="space-y-2 border-t pt-3 mt-1">
              {allUpdates.map((upd) => (
                <div key={upd.id} className="text-sm border-l-2 border-muted pl-3 py-1">
                  <p>{upd.content}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {upd.author.name} · {formatDate(upd.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AddUpdateDialog
        open={showAddUpdate}
        onClose={() => setShowAddUpdate(false)}
        issueId={issue.id}
        onSuccess={() => {
          setShowAddUpdate(false);
          setAllUpdates(null);
          setExpanded(false);
          onRefresh();
        }}
      />

      <EditIssueDialog
        open={showEdit}
        onClose={() => setShowEdit(false)}
        issue={issue}
        onSuccess={() => {
          setShowEdit(false);
          onRefresh();
        }}
      />
    </>
  );
}
