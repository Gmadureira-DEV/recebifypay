import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formata data de forma segura (DD/MM/YYYY) tratando anos corrompidos e valores inválidos.
 */
export function formatDate(val: string | Date | null | undefined): string {
  if (!val) return "—";
  try {
    let date: Date;
    if (typeof val === "string") {
      // Se for apenas YYYY-MM-DD
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        const parts = val.split("-");
        const year = parseInt(parts[0], 10);
        if (isNaN(year) || year < 1900 || year > 2100) return "—";
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
      date = new Date(val);
    } else {
      date = val;
    }

    if (isNaN(date.getTime())) return "—";

    const year = date.getFullYear();
    // Proteção contra ano corrompido (ex: 60810)
    if (year < 1900 || year > 2100) return "—";

    return date.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  } catch (e) {
    return "—";
  }
}

/**
 * Formata data e hora de forma segura (DD/MM/YYYY às HH:mm).
 */
export function formatDateTime(val: string | Date | null | undefined): string {
  if (!val) return "—";
  try {
    const date = typeof val === "string" ? new Date(val) : val;
    if (isNaN(date.getTime())) return "—";

    const year = date.getFullYear();
    if (year < 1900 || year > 2100) return "—";

    const dateStr = date.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    const timeStr = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
    return `${dateStr} às ${timeStr}`;
  } catch (e) {
    return "—";
  }
}

/**
 * Formata valor numérico para Moeda (R$ 0,00).
 */
export function formatCurrency(val: number | string | null | undefined): string {
  const num = typeof val === "string" ? parseFloat(val) : (val ?? 0);
  if (isNaN(num)) return "R$ 0,00";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(num);
}
