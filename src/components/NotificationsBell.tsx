"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Bell } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/categories";

interface StaleIssue {
  id: string;
  title: string;
  category: string;
  clientId: string;
  clientName: string;
  daysStale: number;
}

interface ClientGroup {
  clientId: string;
  clientName: string;
  items: StaleIssue[];
}

function groupByClient(items: StaleIssue[]): ClientGroup[] {
  const groups = new Map<string, ClientGroup>();
  for (const item of items) {
    let group = groups.get(item.clientId);
    if (!group) {
      group = { clientId: item.clientId, clientName: item.clientName, items: [] };
      groups.set(item.clientId, group);
    }
    group.items.push(item);
  }
  // A API já ordena por dias parado; a ordem dos grupos segue o card mais crítico de cada cliente
  return Array.from(groups.values());
}

export default function NotificationsBell() {
  const [items, setItems] = useState<StaleIssue[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await fetch("/api/notifications");
      if (res.ok && active) setItems(await res.json());
    }
    load();
    const interval = setInterval(load, 5 * 60 * 1000);
    return () => { active = false; clearInterval(interval); };
  }, []);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="relative h-9 w-9 p-0">
          <Bell className="h-4 w-4" />
          {items.length > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 p-0 flex items-center justify-center text-[10px] rounded-full"
            >
              {items.length > 9 ? "9+" : items.length}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="px-3 py-2.5 border-b">
          <p className="text-sm font-semibold">Sem movimentação há 10+ dias</p>
          <p className="text-xs text-muted-foreground">
            Cards pendentes que precisam de atenção
          </p>
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Tudo em dia! Nenhum card parado. 🎉
          </p>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {groupByClient(items).map((group) => (
              <div key={group.clientId} className="border-b last:border-b-0">
                <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-muted/60 sticky top-0">
                  <span className="text-xs font-semibold text-primary truncate">
                    {group.clientName}
                  </span>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {group.items.length} card{group.items.length !== 1 ? "s" : ""}
                  </span>
                </div>
                {group.items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/clientes/${item.clientId}?category=${item.category}`}
                    className="block px-3 py-2 hover:bg-muted transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                      <span className={`text-xs font-medium shrink-0 ${item.daysStale >= 20 ? "text-red-500" : "text-orange-500"}`}>
                        {item.daysStale}d
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {CATEGORY_LABELS[item.category] ?? item.category}
                    </p>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
