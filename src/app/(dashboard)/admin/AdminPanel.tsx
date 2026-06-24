"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Trash2, Pencil, Plus } from "lucide-react";

const ROLE_LABELS: Record<string, string> = {
  MANAGER: "Gestor",
  CONSULTANT: "Consultor",
  RESIDENT: "Residente",
  N2: "N2",
  N3: "N3",
  RELACIONAMENTO: "Relacionamento",
};

const FULL_ACCESS_ROLES = ["MANAGER", "N2", "N3", "RELACIONAMENTO"];

interface Client { id: string; name: string; grafanaUrl?: string | null }
interface UserClient { client: { id: string; name: string } }
interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date | string;
  clients: UserClient[];
}

interface Props {
  initialUsers: User[];
  initialClients: Client[];
}

export default function AdminPanel({ initialUsers, initialClients }: Props) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [clients, setClients] = useState<Client[]>(initialClients);

  // User dialog
  const [userDialog, setUserDialog] = useState<"create" | "edit" | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userRole, setUserRole] = useState("RESIDENT");
  const [userClientIds, setUserClientIds] = useState<string[]>([]);
  const [userLoading, setUserLoading] = useState(false);
  const [userError, setUserError] = useState("");

  // Client dialog
  const [clientDialog, setClientDialog] = useState<"create" | "edit" | null>(null);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientGrafana, setClientGrafana] = useState("");
  const [clientLoading, setClientLoading] = useState(false);
  const [clientError, setClientError] = useState("");

  function openCreateUser() {
    setEditingUser(null);
    setUserName(""); setUserEmail(""); setUserPassword(""); setUserRole("RESIDENT"); setUserClientIds([]);
    setUserError("");
    setUserDialog("create");
  }

  function openEditUser(user: User) {
    setEditingUser(user);
    setUserName(user.name); setUserEmail(user.email); setUserPassword(""); setUserRole(user.role);
    setUserClientIds(user.clients.map((uc) => uc.client.id));
    setUserError("");
    setUserDialog("edit");
  }

  async function handleUserSubmit(e: React.FormEvent) {
    e.preventDefault();
    setUserLoading(true); setUserError("");

    if (userDialog === "create") {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: userName, email: userEmail, password: userPassword, role: userRole, clientIds: userClientIds }),
      });
      if (!res.ok) { const d = await res.json(); setUserError(d.error ?? "Erro ao criar usuário."); setUserLoading(false); return; }
    } else if (editingUser) {
      const body: Record<string, unknown> = { name: userName, email: userEmail, role: userRole, clientIds: userClientIds };
      if (userPassword) body.password = userPassword;
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) { const d = await res.json(); setUserError(d.error ?? "Erro ao salvar."); setUserLoading(false); return; }
    }

    const updated = await fetch("/api/admin/users").then((r) => r.json());
    setUsers(updated);
    setUserLoading(false);
    setUserDialog(null);
  }

  async function handleDeleteUser(id: string) {
    if (!confirm("Excluir este usuário?")) return;
    await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    setUsers((prev) => prev.filter((u) => u.id !== id));
  }

  function toggleClientId(id: string) {
    setUserClientIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  }

  function openCreateClient() {
    setEditingClient(null);
    setClientName(""); setClientGrafana(""); setClientError("");
    setClientDialog("create");
  }

  function openEditClient(client: Client) {
    setEditingClient(client);
    setClientName(client.name); setClientGrafana(client.grafanaUrl ?? "");
    setClientError("");
    setClientDialog("edit");
  }

  async function handleClientSubmit(e: React.FormEvent) {
    e.preventDefault();
    setClientLoading(true); setClientError("");
    const body = { name: clientName, grafanaUrl: clientGrafana || null };

    if (clientDialog === "create") {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) { setClientError("Erro ao criar cliente."); setClientLoading(false); return; }
    } else if (editingClient) {
      const res = await fetch(`/api/clients/${editingClient.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) { setClientError("Erro ao salvar."); setClientLoading(false); return; }
    }

    const updated = await fetch("/api/clients").then((r) => r.json());
    setClients(updated);
    setClientLoading(false);
    setClientDialog(null);
  }

  async function handleDeleteClient(id: string) {
    if (!confirm("Excluir este cliente e todos os seus dados?")) return;
    await fetch(`/api/clients/${id}`, { method: "DELETE" });
    setClients((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Administração</h1>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Usuários ({users.length})</TabsTrigger>
          <TabsTrigger value="clients">Clientes ({clients.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-4 space-y-3">
          <Button size="sm" onClick={openCreateUser}>
            <Plus className="h-4 w-4 mr-1" />
            Novo usuário
          </Button>
          {users.map((user) => (
            <Card key={user.id}>
              <CardContent className="py-3 px-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{user.name}</span>
                    <Badge variant="secondary" className="text-xs">{ROLE_LABELS[user.role]}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                  {user.clients.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Clientes: {user.clients.map((uc) => uc.client.name).join(", ")}
                    </p>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditUser(user)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteUser(user.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="clients" className="mt-4 space-y-3">
          <Button size="sm" onClick={openCreateClient}>
            <Plus className="h-4 w-4 mr-1" />
            Novo cliente
          </Button>
          {clients.map((client) => (
            <Card key={client.id}>
              <CardContent className="py-3 px-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-sm">{client.name}</p>
                  {client.grafanaUrl && (
                    <p className="text-xs text-muted-foreground truncate max-w-xs">{client.grafanaUrl}</p>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditClient(client)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteClient(client.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {/* User Dialog */}
      <Dialog open={!!userDialog} onOpenChange={(v) => !v && setUserDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{userDialog === "create" ? "Novo Usuário" : "Editar Usuário"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUserSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input value={userName} onChange={(e) => setUserName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>{userDialog === "create" ? "Senha" : "Nova senha (deixe em branco para manter)"}</Label>
              <Input type="password" value={userPassword} onChange={(e) => setUserPassword(e.target.value)} required={userDialog === "create"} />
            </div>
            <div className="space-y-2">
              <Label>Perfil</Label>
              <Select value={userRole} onValueChange={setUserRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="RESIDENT">Residente</SelectItem>
                  <SelectItem value="CONSULTANT">Consultor</SelectItem>
                  <SelectItem value="N2">N2</SelectItem>
                  <SelectItem value="N3">N3</SelectItem>
                  <SelectItem value="RELACIONAMENTO">Relacionamento</SelectItem>
                  <SelectItem value="MANAGER">Gestor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {FULL_ACCESS_ROLES.includes(userRole) ? (
              <div className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
                Este perfil acessa todos os clientes automaticamente.
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Clientes</Label>
                <div className="border rounded-md p-2 space-y-1 max-h-40 overflow-y-auto">
                  {clients.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 px-1 py-0.5 rounded">
                      <input
                        type="checkbox"
                        checked={userClientIds.includes(c.id)}
                        onChange={() => toggleClientId(c.id)}
                        className="rounded"
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
              </div>
            )}
            {userError && <p className="text-sm text-destructive">{userError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUserDialog(null)}>Cancelar</Button>
              <Button type="submit" disabled={userLoading}>{userLoading ? "Salvando..." : "Salvar"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Client Dialog */}
      <Dialog open={!!clientDialog} onOpenChange={(v) => !v && setClientDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{clientDialog === "create" ? "Novo Cliente" : "Editar Cliente"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleClientSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input value={clientName} onChange={(e) => setClientName(e.target.value)} required placeholder="Ex: PGUSP" />
            </div>
            <div className="space-y-2">
              <Label>URL do Grafana (opcional)</Label>
              <Input type="url" value={clientGrafana} onChange={(e) => setClientGrafana(e.target.value)} placeholder="https://grafana.exemplo.com/..." />
            </div>
            {clientError && <p className="text-sm text-destructive">{clientError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setClientDialog(null)}>Cancelar</Button>
              <Button type="submit" disabled={clientLoading}>{clientLoading ? "Salvando..." : "Salvar"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
