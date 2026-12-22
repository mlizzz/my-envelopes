import { Envelope } from '../types';

export function formatEUR(cents: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100);
}

export function eurosToCents(input: string): number {
  const normalized = input.replace(',', '.').replace(/[^0-9.-]/g, '');
  const val = parseFloat(normalized);
  if (Number.isNaN(val)) return 0;
  return Math.round(val * 100);
}

export function realPercent(envelopeCents: number, accountCents: number): number {
  if (accountCents <= 0) return 0;
  return Math.round((envelopeCents / accountCents) * 100);
}

export interface AllocationResult {
  allocations: Record<string, number>; // envelopeId -> cents added
  otherAddedCents: number;
  error?: string;
}

/**
 * Répartition automatique conforme aux règles validées :
 * 1. Enveloppes fixes prioritaires (proportionnel au manque si apport insuffisant).
 *    Tout centime d'arrondi va dans « Autres ».
 * 2. Enveloppes en pourcentage sur le reste.
 *    Si la somme des pourcentages > 100 %, configuration invalide.
 *    Les reliquats (< 100 % ou arrondis) vont dans « Autres ».
 * 3. Enveloppes manuelles exclues de l'automatisme.
 */
export function computeAutoAllocation(
  depositCents: number,
  envelopes: Envelope[]
): AllocationResult {
  const active = envelopes.filter((e) => !e.archived);
  const fixedEnvs = active.filter((e) => e.mode === 'fixed');
  const pctEnvs = active.filter((e) => e.mode === 'percentage');
  const otherEnv = active.find((e) => e.mode === 'other');

  const totalPct = pctEnvs.reduce((s, e) => s + (e.targetPercent ?? 0), 0);
  if (totalPct > 100) {
    return {
      allocations: {},
      otherAddedCents: 0,
      error: `Configuration invalide : la somme des pourcentages (${totalPct}%) dépasse 100%.`,
    };
  }

  const allocations: Record<string, number> = {};
  let remaining = depositCents;

  // 1. Enveloppes fixes
  const needs = fixedEnvs
    .map((e) => ({
      env: e,
      missing: Math.max(0, (e.targetCents ?? 0) - e.balanceCents),
    }))
    .filter((n) => n.missing > 0);

  const totalMissing = needs.reduce((s, n) => s + n.missing, 0);

  if (totalMissing > 0 && remaining > 0) {
    if (remaining >= totalMissing) {
      for (const n of needs) {
        allocations[n.env.id] = n.missing;
        remaining -= n.missing;
      }
    } else {
      let distributed = 0;
      for (const n of needs) {
        const share = Math.floor((remaining * n.missing) / totalMissing);
        allocations[n.env.id] = share;
        distributed += share;
      }
      // Centimes résiduels -> Autres (décision validée)
      const roundingRemainder = remaining - distributed;
      remaining = 0;
      if (otherEnv && roundingRemainder > 0) {
        allocations[otherEnv.id] = (allocations[otherEnv.id] ?? 0) + roundingRemainder;
      }
    }
  }

  // 2. Enveloppes en pourcentage
  if (remaining > 0 && pctEnvs.length > 0) {
    let distributed = 0;
    for (const e of pctEnvs) {
      const pct = e.targetPercent ?? 0;
      if (pct <= 0) continue;
      const share = Math.floor((remaining * pct) / 100);
      allocations[e.id] = (allocations[e.id] ?? 0) + share;
      distributed += share;
    }
    remaining -= distributed;
  }

  // 3. Reliquat -> Autres
  if (remaining > 0 && otherEnv) {
    allocations[otherEnv.id] = (allocations[otherEnv.id] ?? 0) + remaining;
  }

  const otherAddedCents = otherEnv ? (allocations[otherEnv.id] ?? 0) : 0;
  return { allocations, otherAddedCents };
}

export function verifyAccountInvariant(accountBalance: number, envelopes: Envelope[]): boolean {
  const sum = envelopes.filter((e) => !e.archived).reduce((s, e) => s + e.balanceCents, 0);
  return sum === accountBalance;
}
