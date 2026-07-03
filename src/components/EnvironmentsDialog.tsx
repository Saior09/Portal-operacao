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
import { Check, Plus, Trash2 } from "lucide-react";

export interface Environment {
  id: string;
  name: string;
  version?: string | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  clientId: string;
  environments: Environment[];
  onChanged: () => void;
}

function EnvironmentRow({ env, onChanged }: { env: Environment; onChanged: () => void }) {
  const [name, setName] = useState(env.name);
  const [version, setVersion] = useState(env.version ?? "");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const dirty = name.trim() !== env.name || version.trim() !== (env.version ?? "");

  async function handleSave() {
    if (!name.trim()) return;
    setSaving(true);
    await fetch(`/api/environments/${env.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), version: version.trim() || null }),
    });
    setSaving(false);
    onChanged();
  }

  async function handleDelete() {
    await fetch(`/api/environments/${env.id}`, { method: "DELETE" });
    onChanged();
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ambiente"
          className="h-8 text-sm flex-1"
        />
        <Input
          value={version}
          onChange={(e) => setVersion(e.target.value)}
          placeholder="Versão"
          className="h-8 text-sm w-32"
        />
        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 shrink-0"
          onClick={handleSave}
          disabled={!dirty || saving || !name.trim()}
          title="Salvar alterações"
        >
          <Check className={`h-4 w-4 ${dirty ? "text-green-600" : "text-muted-foreground/40"}`} />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 shrink-0 text-muted-foreground hover:text-destructive"
          onClick={() => setConfirmDelete(true)}
          title="Remover ambiente"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      {confirmDelete && (
        <div className="flex items-center gap-3 pl-1">
          <span className="text-xs text-destructive font-medium">Remover este ambiente?</span>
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

export default function EnvironmentsDialog({ open, onClose, clientId, environments, onChanged }: Props) {
  const [newName, setNewName] = useState("");
  const [newVersion, setNewVersion] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!open) {
      setNewName("");
      setNewVersion("");
    }
  }, [open]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setAdding(true);
    await fetch(`/api/clients/${clientId}/environments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), version: newVersion.trim() || null }),
    });
    setAdding(false);
    setNewName("");
    setNewVersion("");
    onChanged();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ambientes do cliente</DialogTitle>
        </DialogHeader>

        <div className="space-y-2">
          {environments.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Nenhum ambiente cadastrado ainda.
            </p>
          )}
          {environments.map((env) => (
            <EnvironmentRow key={env.id} env={env} onChanged={onChanged} />
          ))}
        </div>

        <form onSubmit={handleAdd} className="flex items-center gap-2 border-t pt-3">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ex: Produção"
            className="h-8 text-sm flex-1"
          />
          <Input
            value={newVersion}
            onChange={(e) => setNewVersion(e.target.value)}
            placeholder="Ex: v2.3.1"
            className="h-8 text-sm w-32"
          />
          <Button type="submit" size="sm" className="h-8 shrink-0" disabled={adding || !newName.trim()}>
            <Plus className="h-4 w-4" />
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
