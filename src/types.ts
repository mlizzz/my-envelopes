export type EnvelopeMode = 'fixed' | 'percentage' | 'manual' | 'other';

export interface Envelope {
  id: string;
  accountId: string;
  name: string;
  icon: string;
  color: string;
  balanceCents: number;
  mode: EnvelopeMode;
  targetCents?: number;      // pour mode 'fixed'
  targetPercent?: number;    // pour mode 'percentage' (0..100)
  archived: boolean;
  createdAt: string;
}

export interface Account {
  id: string;
  name: string;
  type: string;
  balanceCents: number;
  createdAt: string;
}

export type OperationType =
  | 'deposit_allocation'
  | 'withdrawal'
  | 'transfer_other'
  | 'adjustment'
  | 'envelope_created'
  | 'envelope_archived';

export interface HistoryEntry {
  id: string;
  date: string;
  accountId: string;
  accountName: string;
  envelopeId?: string;
  envelopeName?: string;
  type: OperationType;
  amountCents: number;
  note: string;
  balanceBeforeCents?: number;
  balanceAfterCents?: number;
}

export interface AppData {
  version: number;
  accounts: Account[];
  envelopes: Envelope[];
  history: HistoryEntry[];
}
