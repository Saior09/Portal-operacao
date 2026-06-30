"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search } from "lucide-react";

const CATEGORIES = [
  { key: "INFRASTRUCTURE", label: "Infraestrutura" },
  { key: "N2", label: "Chamados N2" },
  { key: "MONITORING", label: "Monitoramento" },
  { key: "RTC", label: "RTC" },
  { key: "SOB_DEMANDA", label: "Sob Demanda" },
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  INFRASTRUCTURE: "Infraestrutura",
  N2: "Chamados N2",
  MONITORING: "Monitoramento",
  RTC: "RTC",
  SOB_DEMANDA: "Sob Demanda",
};

interface IssueOption {
  id: string;
  title: string;
  category: string;
  status: string;
  linkedIssue: object | null;
  linkedBy: object | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  issueId: string;
  clientId: string;
  onSuccess: () => void;
}

export default function LinkIssueDialog({ open, onClose, issueId, clientId, onSuccess }: Props) {
  const [tab, setTab] = useState<"existing" | "new">("existing");
  const [allIssues, setAllIssues] = useState<IssueOption[]>([]);
  const [query, setQuery] = useState("");
  const [linking, setLinking] = useState(false);
  const [error, setError] = useState("");

  const [newCategory, setNewCategory] = useState("INFRASTRUCTURE");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setError("");
    setTab("existing");
    setNewTitle("");
    setNewDescription("");
    setNewCategory("INFRASTRUCTURE");

    fetch(`/api/clients/${clientId}/issues`)
      .then((r) => r.json())
      .then(setAllIssues)
      .catch(() => {});
  }, [open, clientId]);

  const available = allIssues.filter(
    (i) => i.id !== issueId && !i.linkedIssue && !i.linkedBy
  );

  const filtered = query.trim()
    ? available.filter((i) =>
        i.title.toLowerCase().includes(query.trim().toLowerCase())
      )
    : available;

  async function linkTo(targetId: string) {
    setLinking(true);
    setError("");
    const res = await fetch(`/api/issues/${issueId}/link`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetId }),
    });
    setLinking(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError((data as { error?: string }).error ?? "Erro ao vincular.");
      return;
    }
    onSuccess();
  }

  async function handleCreateAndLink(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    setError("");

    const createRes = await fetch(`/api/clients/${clientId}/issues`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: newCategory,
        title: newTitle.trim(),
        description: newDescription.trim() || null,
      }),
    });

    if (!createRes.ok) {
      setCreating(false);
      setError("Erro ao criar o item.");
      return;
    }

    const created = await createRes.json();
    await linkTo(created.id);
    setCreating(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Vincular item</DialogTitle>
        </DialogHeader>

        <div className="flex border-b -mx-6 px-6">
          {(["existing", "new"] as const).map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setError(""); }}
              className={`pb-2.5 px-3 text-sm font-medium border-b-2 transition-colors ${
                tab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t === "existing" ? "Item existente" : "Criar e vincular"}
            </button>
          ))}
        </div>

        {tab === "existing" && (
          <div className="space-y-3 pt-1">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por título..."
                className="pl-8 h-8 text-sm"
                autoFocus
              />
            </div>

            <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
              {filtered.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">
                  {query.trim() ? "Nenhum resultado." : "Nenhum item disponível para vincular."}
                </p>
              )}
              {filtered.map((i) => (
                <button
                  key={i.id}
                  onClick={() => linkTo(i.id)}
                  disabled={linking}
                  className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-muted transition-colors disabled:opacity-50"
                >
                  <Badge variant="outline" className="text-[10px] shrink-0 h-5 font-normal">
                    {CATEGORY_LABELS[i.category]}
                  </Badge>
                  <span className="text-sm font-medium truncate">{i.title}</span>
                </button>
              ))}
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
        )}

        {tab === "new" && (
          <form onSubmit={handleCreateAndLink} className="space-y-4 pt-1">
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select value={newCategory} onValueChange={setNewCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.key} value={c.key}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Título</Label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ex: Defect 123456"
                autoFocus
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Descrição (opcional)</Label>
              <Textarea
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                rows={2}
                placeholder="Detalhes..."
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={creating || !newTitle.trim()}>
                {creating ? "Criando..." : "Criar e vincular"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
