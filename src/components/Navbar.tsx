"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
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
import { Moon, Sun } from "lucide-react";
import ChangePasswordDialog from "@/components/ChangePasswordDialog";
import NotificationsBell from "@/components/NotificationsBell";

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
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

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
              className="text-sm font-semibold hover:text-primary transition-colors hidden sm:block"
            >
              Atividades recentes
            </Link>
          </nav>

          <div className="flex items-center gap-1">
            <NotificationsBell />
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
              {mounted && (
                <DropdownMenuItem
                  onSelect={() => setTheme(theme === "dark" ? "light" : "dark")}
                >
                  {theme === "dark"
                    ? <><Sun className="h-4 w-4 mr-2" />Modo claro</>
                    : <><Moon className="h-4 w-4 mr-2" />Modo noturno</>}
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
        </div>
      </header>

      <ChangePasswordDialog
        open={showChangePassword}
        onClose={() => setShowChangePassword(false)}
      />
    </>
  );
}
