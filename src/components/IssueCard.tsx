"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChevronDown, ChevronUp, Plus, CheckCircle2, Clock, User, Pencil, Trash2, Link2, X } from "lucide-react";
import Link from "next/link";
import AddUpdateDialog from "./AddUpdateDialog";
import EditIssueDialog from "./EditIssueDialog";
import LinkIssueDialog from "./LinkIssueDialog";

export interface IssueUpdate {
  id: string;
  title: string;
  description?: string | null;
  createdAt: string;
  author: { name: string };
}

interface LinkedIssuePreview {
  id: string;
  title: string;
  category: string;
  status: string;
}

export interface Issue {
  id: string;
  clientId: string;
  title: string;
  description?: string | null;
  status: "PENDING" | "WAITING_CLIENT" | "RESOLVED";
  waitingSince?: string | null;
  category: string;
  createdAt: string;
  updates: IssueUpdate[];
  _count: { updates: number };
  linkedIssue?: LinkedIssuePreview | null;
  linkedBy?: LinkedIssuePreview | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  INFRASTRUCTURE: "Infraestrutura",
  N2: "Chamados N2",
  MONITORING: "Monitoramento",
  RTC: "RTC",
  SOB_DEMANDA: "Sob Demanda",
};

interface Props {
  issue: Issue;
  onRefresh: () => void;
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

function timeOpen(iso: string): { duration: string; cls: string } {
  const ms = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(ms / 3600000);
  const days = Math.floor(ms / 86400000);
  const weeks = Math.floor(days / 7);

  if (weeks >= 2) return { duration: `${weeks} sem.`, cls: "text-red-500" };
  if (days >= 5)  return { duration: `${days}d`,      cls: "text-orange-500" };
  if (days >= 2)  return { duration: `${days}d`,      cls: "text-amber-500" };
  if (days >= 1)  return { duration: `${days}d`,      cls: "text-muted-foreground" };
  return          { duration: `${hours}h`,            cls: "text-muted-foreground" };
}

const STATUS_CONFIG = {
  PENDING: {
    border: "border-l-amber-500",
    icon: <Clock className="h-4 w-4 text-amber-500 shrink-0" />,
    badgeCls: "border-amber-500 text-amber-600",
    label: "Pendente",
  },
  WAITING_CLIENT: {
    border: "border-l-blue-400",
    icon: <User className="h-4 w-4 text-blue-500 shrink-0" />,
    badgeCls: "border-blue-400 text-blue-600",
    label: "Aguardando cliente",
  },
  RESOLVED: {
    border: "border-l-green-500",
    icon: <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />,
    badgeCls: "",
    label: "Resolvido",
  },
};

interface UpdateHistoryItemProps {
  upd: IssueUpdate;
  onEdited: (updated: IssueUpdate) => void;
  onDeleted: (id: string) => void;
}

function UpdateHistoryItem({ upd, onEdited, onDeleted }: UpdateHistoryItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(upd.title);
  const [editDescription, setEditDescription] = useState(upd.description ?? "");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleSave() {
    if (!editTitle.trim()) return;
    setSaving(true);
    const res = await fetch(`/api/updates/${upd.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editTitle.trim(), description: editDescription.trim() || null }),
    });
    setSaving(false);
    if (res.ok) {
      const updated = await res.json();
      onEdited({ ...updated, createdAt: upd.createdAt });
      setEditing(false);
    }
  }

  async function handleDelete() {
    await fetch(`/api/updates/${upd.id}`, { method: "DELETE" });
    onDeleted(upd.id);
  }

  if (editing) {
    return (
      <div className="text-sm border-l-2 border-primary pl-3 py-2 space-y-2">
        <Input
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          className="h-7 text-sm"
          autoFocus
        />
        <Textarea
          value={editDescription}
          onChange={(e) => setEditDescription(e.target.value)}
          rows={2}
          className="text-sm resize-none"
          placeholder="Descrição (opcional)"
        />
        <div className="flex gap-2">
          <Button size="sm" className="h-6 text-xs px-2" onClick={handleSave} disabled={saving || !editTitle.trim()}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
          <Button size="sm" variant="ghost" className="h-6 text-xs px-2" onClick={() => { setEditing(false); setEditTitle(upd.title); setEditDescription(upd.description ?? ""); }}>
            Cancelar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="text-sm border-l-2 border-muted pl-3 py-1.5 group">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-foreground/90">{upd.title}</p>
          {upd.description && (
            <p className={`text-muted-foreground mt-0.5 break-words ${expanded ? "whitespace-pre-wrap" : "line-clamp-1"}`}>
              {upd.description}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-1 opacity-70">
            {upd.author.name} · {formatDate(upd.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {upd.description && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-muted-foreground hover:text-foreground p-0.5 rounded"
            >
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
          <button
            onClick={() => setEditing(true)}
            className="text-muted-foreground hover:text-foreground p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setConfirmDelete(true)}
            className="text-muted-foreground hover:text-destructive p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      {confirmDelete && (
        <div className="flex items-center gap-3 mt-1.5">
          <span className="text-xs text-destructive font-medium">Excluir esta atualização?</span>
          <button onClick={handleDelete} className="text-xs text-destructive font-semibold hover:underline">
            Confirmar
          </button>
          <button onClick={() => setConfirmDelete(false)} className="text-xs text-muted-foreground hover:underline">
            Cancelar
          </button>
        </div>
      )}
    </div>
  );
}

export default function IssueCard({ issue, onRefresh }: Props) {
  const [cardExpanded, setCardExpanded] = useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [allUpdates, setAllUpdates] = useState<IssueUpdate[] | null>(null);
  const [loadingUpdates, setLoadingUpdates] = useState(false);
  const [deletedCount, setDeletedCount] = useState(0);
  const [showAddUpdate, setShowAddUpdate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showLink, setShowLink] = useState(false);

  const latestUpdate = issue.updates[0];
  const cfg = STATUS_CONFIG[issue.status];
  const isResolved = issue.status === "RESOLVED";
  const updateCount = issue._count.updates - deletedCount;
  const linked = issue.linkedIssue ?? issue.linkedBy ?? null;

  async function handleUnlink() {
    await fetch(`/api/issues/${issue.id}/link`, { method: "DELETE" });
    onRefresh();
  }

  async function toggleHistory() {
    if (!allUpdates) {
      setLoadingUpdates(true);
      const res = await fetch(`/api/issues/${issue.id}/updates`);
      const data = await res.json();
      setAllUpdates(data);
      setLoadingUpdates(false);
      setHistoryExpanded(true);
    } else {
      setHistoryExpanded(!historyExpanded);
    }
  }

  function handleUpdateEdited(updated: IssueUpdate) {
    setAllUpdates((prev) => prev ? prev.map((u) => u.id === updated.id ? updated : u) : null);
  }

  function handleUpdateDeleted(id: string) {
    setAllUpdates((prev) => prev ? prev.filter((u) => u.id !== id) : null);
    setDeletedCount((n) => n + 1);
  }

  return (
    <>
      <Card className={`group/card border-l-4 ${cfg.border}`}>
        {/* Header */}
        <div className="flex items-center gap-2 px-4 pt-3 pb-1.5">
          {cfg.icon}
          <button
            onClick={() => setShowEdit(true)}
            className="flex-1 min-w-0 font-medium text-sm text-left hover:underline truncate"
          >
            {issue.title}
          </button>
          <Badge
            variant={isResolved ? "secondary" : "outline"}
            className={`shrink-0 text-xs ${cfg.badgeCls}`}
          >
            {cfg.label}
          </Badge>
          <button
            onClick={() => setCardExpanded(!cardExpanded)}
            className="shrink-0 text-muted-foreground hover:text-foreground p-0.5 rounded"
          >
            {cardExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        {/* Issue description */}
        {issue.description && (
          <div className="px-4 pb-2">
            <p className={`text-sm text-muted-foreground break-words ${cardExpanded ? "whitespace-pre-wrap" : "line-clamp-1"}`}>
              {issue.description}
            </p>
          </div>
        )}

        {/* Última atualização */}
        {latestUpdate && (
          <div className="mx-4 mb-2 bg-muted/50 rounded px-3 py-2">
            <p className="text-xs font-medium text-muted-foreground mb-1">Última atualização</p>
            <p className="text-sm font-medium text-foreground/90">{latestUpdate.title}</p>
            {latestUpdate.description && (
              <p className={`text-sm text-muted-foreground mt-0.5 break-words ${cardExpanded ? "whitespace-pre-wrap" : "line-clamp-1"}`}>
                {latestUpdate.description}
              </p>
            )}
            <p className="text-xs text-muted-foreground mt-1 opacity-70">
              {latestUpdate.author.name} · {formatDate(latestUpdate.createdAt)}
            </p>
          </div>
        )}

        {/* Vínculo */}
        {linked && (
          <div className="mx-4 mb-2 flex items-center gap-2 bg-muted/50 rounded px-2.5 py-1.5">
            <Link2 className="h-3 w-3 text-muted-foreground shrink-0" />
            <span className="text-xs text-muted-foreground shrink-0">
              {CATEGORY_LABELS[linked.category]}:
            </span>
            <Link
              href={`/clientes/${issue.clientId}?category=${linked.category}&linked=true`}
              className="text-xs font-medium truncate flex-1 hover:underline"
            >
              {linked.title}
            </Link>
            <button
              onClick={handleUnlink}
              className="text-muted-foreground hover:text-destructive shrink-0 transition-colors"
              title="Desvincular"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between px-4 pb-3 pt-1">
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="h-7 text-xs px-2" onClick={() => setShowAddUpdate(true)}>
              <Plus className="h-3 w-3 mr-1" />
              Atualização
            </Button>
            {!linked && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs px-2"
                onClick={() => setShowLink(true)}
              >
                <Link2 className="h-3 w-3 mr-1" />
                Vincular
              </Button>
            )}
            {updateCount > 0 && (
              <Button variant="ghost" size="sm" className="h-7 text-xs px-2" onClick={toggleHistory} disabled={loadingUpdates}>
                {loadingUpdates ? "Carregando..." : historyExpanded
                  ? <><ChevronUp className="h-3 w-3 mr-1" />Ocultar histórico</>
                  : <><ChevronDown className="h-3 w-3 mr-1" />Ver histórico ({updateCount})</>}
              </Button>
            )}
          </div>

          {isResolved ? (
            <span className="text-xs text-muted-foreground">{formatDate(issue.createdAt)}</span>
          ) : (
            <div className="flex flex-col items-end gap-0.5">
              <span className={`text-xs font-medium ${timeOpen(issue.createdAt).cls}`}>
                Aberto há {timeOpen(issue.createdAt).duration}
              </span>
              {issue.status === "WAITING_CLIENT" && issue.waitingSince && (
                <span className="text-xs font-medium text-blue-500">
                  Aguardando há {timeOpen(issue.waitingSince).duration}
                </span>
              )}
              {(() => {
                const lastActivity = issue.updates[0]?.createdAt ?? issue.createdAt;
                const { duration, cls } = timeOpen(lastActivity);
                return (
                  <span className={`text-xs ${cls} opacity-75`}>
                    Sem movimentação há {duration}
                  </span>
                );
              })()}
            </div>
          )}
        </div>

        {/* History */}
        {historyExpanded && allUpdates && (
          <div className="mx-4 pb-3 border-t pt-3 space-y-1">
            {allUpdates.map((upd) => (
              <UpdateHistoryItem
                key={upd.id}
                upd={upd}
                onEdited={handleUpdateEdited}
                onDeleted={handleUpdateDeleted}
              />
            ))}
          </div>
        )}
      </Card>

      <AddUpdateDialog
        open={showAddUpdate}
        onClose={() => setShowAddUpdate(false)}
        issueId={issue.id}
        currentStatus={issue.status}
        onSuccess={() => {
          setShowAddUpdate(false);
          setAllUpdates(null);
          setHistoryExpanded(false);
          setDeletedCount(0);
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

      <LinkIssueDialog
        open={showLink}
        onClose={() => setShowLink(false)}
        issueId={issue.id}
        clientId={issue.clientId}
        onSuccess={() => {
          setShowLink(false);
          onRefresh();
        }}
      />
    </>
  );
}
