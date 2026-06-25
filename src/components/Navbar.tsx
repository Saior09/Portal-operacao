"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import ChangePasswordDialog from "@/components/ChangePasswordDialog";

const ROLE_LABELS: Record<string, string> = {
  MANAGER: "Gestor",
  CONSULTANT: "Consultor",
  RESIDENT: "Residente",
  N2: "N2",
  N3: "N3",
  RELACIONAMENTO: "Relacionamento",
};

interface Props {
  user: { name?: string | null; email?: string | null; role: string };
}

export default function Navbar({ user }: Props) {
  const [showChangePassword, setShowChangePassword] = useState(false);

  const initials = user.name
    ? user.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : "??";

  return (
    <>
      <header className="border-b bg-background sticky top-0 z-10">
        <div className="container mx-auto px-4 max-w-7xl h-14 flex items-center justify-between">
          <nav className="flex items-center gap-5">
            <Link href="/" className="font-bold text-lg tracking-tight">
              Painel Operacional
            </Link>
            <Link
              href="/atividade"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors hidden sm:block"
            >
              Atividade
            </Link>
          </nav>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2 h-auto py-1.5">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                </Avatar>
                <span className="text-sm hidden sm:block">{user.name}</span>
                <Badge variant="secondary" className="text-xs hidden sm:flex">
                  {ROLE_LABELS[user.role] ?? user.role}
                </Badge>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <div className="px-2 py-1.5">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground break-all">{user.email}</p>
              </div>
              <DropdownMenuSeparator />
              {user.role === "MANAGER" && (
                <DropdownMenuItem asChild>
                  <Link href="/admin">Administração</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => setShowChangePassword(true)}>
                Alterar senha
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => signOut({ callbackUrl: "/login" })}
              >
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <ChangePasswordDialog
        open={showChangePassword}
        onClose={() => setShowChangePassword(false)}
      />
    </>
  );
}
