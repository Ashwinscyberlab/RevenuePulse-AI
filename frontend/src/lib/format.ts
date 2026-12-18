/**
 * Hydration-safe formatting utilities
 * Uses explicit 'en-US' locale to ensure identical output on Node.js SSR and Browser
 */

export function formatNumber(value: number | string | undefined | null): string {
  if (value === undefined || value === null || isNaN(Number(value))) {
    return "0";
  }
  return Number(value).toLocaleString("en-US");
}

export function formatCurrency(value: number | string | undefined | null, prefix = "$"): string {
  return `${prefix}${formatNumber(value)}`;
}

export function formatDate(dateStr: string | Date | undefined | null): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return "";
  }
}
