export const CATEGORIES = [
  { key: "INFRASTRUCTURE", label: "Infraestrutura" },
  { key: "N2", label: "Chamados N2" },
  { key: "MONITORING", label: "Monitoramento" },
  { key: "RTC", label: "RTC" },
  { key: "SOB_DEMANDA", label: "Sob Demanda" },
  { key: "VERSION_UPDATE", label: "Atualização de Versão" },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]["key"];

export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key) as string[];

export const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c.label])
);
