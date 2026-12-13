import { UsageEntry } from '../types/studio';

export interface UsageSummary {
  calls: number;
  okCalls: number;
  costUsd: number;
}

/** Suma les crides (i el cost estimat) d'un personatge i, si es dona, d'un cicle. */
export function summarizeUsage(entries: UsageEntry[], filter: { characterId?: string; cycleId?: string }): UsageSummary {
  let calls = 0, okCalls = 0, costUsd = 0;
  for (const e of entries) {
    if (filter.characterId && e.characterId !== filter.characterId) continue;
    if (filter.cycleId && e.cycleId !== filter.cycleId) continue;
    calls++;
    if (e.ok) okCalls++;
    costUsd += e.costUsd;
  }
  return { calls, okCalls, costUsd };
}

export function formatCost(summary: UsageSummary, priceConfigured: boolean): string {
  if (summary.calls === 0) return 'cap crida';
  const base = `${summary.calls} ${summary.calls === 1 ? 'crida' : 'crides'}`;
  return priceConfigured ? `${base} · ≈ ${summary.costUsd.toFixed(2)} $` : `${base} · sense preu configurat`;
}

/** Cost d'una crida: només es comptabilitza si ha anat bé (les fallides no generen imatge). */
export function callCost(settings: { pricePerImage: number | null }, ok: boolean): number {
  return ok && settings.pricePerImage ? settings.pricePerImage : 0;
}
