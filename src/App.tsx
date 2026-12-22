import React, { useEffect, useMemo, useState } from 'react';
import { AppData, Account, Envelope, EnvelopeMode, HistoryEntry } from './types';
import { loadAppData, saveAppData } from './database/db';
import {
  computeAutoAllocation,
  eurosToCents,
  formatEUR,
  realPercent,
} from './utils/finance';

type Tab = 'home' | 'accounts' | 'history' | 'archives' | 'settings';

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [tab, setTab] = useState<Tab>('home');
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);

  // Modales
  const [modal, setModal] = useState<
    null | 'deposit' | 'withdrawal' | 'transfer' | 'newEnvelope' | 'newAccount'
  >(null);

  // États des formulaires
  const [depositStr, setDepositStr] = useState('');
  const [allocMode, setAllocMode] = useState<'auto' | 'custom'>('auto');
  const [customAllocs, setCustomAllocs] = useState<Record<string, string>>({});

  const [withdrawEnvId, setWithdrawEnvId] = useState('');
  const [withdrawStr, setWithdrawStr] = useState('');
  const [withdrawNote, setWithdrawNote] = useState('');

  const [transferEnvId, setTransferEnvId] = useState('');
  const [transferDirection, setTransferDirection] = useState<'toOther' | 'fromOther'>('toOther');
  const [transferStr, setTransferStr] = useState('');

  const [newEnvName, setNewEnvName] = useState('');
  const [newEnvIcon, setNewEnvIcon] = useState('🌱');
  const [newEnvMode, setNewEnvMode] = useState<EnvelopeMode>('percentage');
  const [newEnvTarget, setNewEnvTarget] = useState('');

  const [newAccName, setNewAccName] = useState('');
  const [newAccType, setNewAccType] = useState('Épargne');
  const [newAccBalance, setNewAccBalance] = useState('');

  useEffect(() => {
    loadAppData().then((loaded) => setData(loaded));
  }, []);

  const persist = (next: AppData) => {
    setData(next);
    saveAppData(next);
  };

  const totalSavingsCents = useMemo(
    () => (data ? data.accounts.reduce((s, a) => s + a.balanceCents, 0) : 0),
    [data]
  );

  const selectedAccount = useMemo(
    () => data?.accounts.find((a) => a.id === selectedAccountId) ?? null,
    [data, selectedAccountId]
  );

  const accountEnvelopes = useMemo(
    () =>
      data && selectedAccountId
        ? data.envelopes.filter((e) => e.accountId === selectedAccountId && !e.archived)
        : [],
    [data, selectedAccountId]
  );

  const archivedEnvelopes = useMemo(
    () => (data ? data.envelopes.filter((e) => e.archived) : []),
    [data]
  );

  if (!data) return <div className="app-shell">Chargement…</div>;

  const addHistory = (entry: Omit<HistoryEntry, 'id' | 'date'>): HistoryEntry => ({
    ...entry,
    id: uid('h'),
    date: new Date().toISOString(),
  });

  // --- ACTIONS ---
  const handleConfirmDeposit = () => {
    if (!selectedAccount) return;
    const depositCents = eurosToCents(depositStr);
    if (depositCents <= 0) return;

    let allocations: Record<string, number> = {};
    if (allocMode === 'auto') {
      const res = computeAutoAllocation(depositCents, accountEnvelopes);
      if (res.error) return;
      allocations = res.allocations;
    } else {
      let sum = 0;
      for (const e of accountEnvelopes) {
        const c = eurosToCents(customAllocs[e.id] ?? '');
        if (c > 0) {
          allocations[e.id] = c;
          sum += c;
        }
      }
      if (sum > depositCents) return;
      const leftover = depositCents - sum;
      const otherEnv = accountEnvelopes.find((e) => e.mode === 'other');
      if (leftover > 0 && otherEnv) {
        allocations[otherEnv.id] = (allocations[otherEnv.id] ?? 0) + leftover;
      }
    }

    const nextAccounts = data.accounts.map((a) =>
      a.id === selectedAccount.id
        ? { ...a, balanceCents: a.balanceCents + depositCents }
        : a
    );
    const nextEnvelopes = data.envelopes.map((e) =>
      allocations[e.id]
        ? { ...e, balanceCents: e.balanceCents + allocations[e.id] }
        : e
    );
    const entry = addHistory({
      accountId: selectedAccount.id,
      accountName: selectedAccount.name,
      type: 'deposit_allocation',
      amountCents: depositCents,
      note: allocMode === 'auto' ? 'Apport (toutes les enveloppes)' : 'Apport (personnalisé)',
      balanceBeforeCents: selectedAccount.balanceCents,
      balanceAfterCents: selectedAccount.balanceCents + depositCents,
    });

    persist({
      ...data,
      accounts: nextAccounts,
      envelopes: nextEnvelopes,
      history: [entry, ...data.history],
    });
    setDepositStr('');
    setCustomAllocs({});
    setModal(null);
  };

  const handleConfirmWithdrawal = () => {
    if (!selectedAccount || !withdrawEnvId) return;
    const amountCents = eurosToCents(withdrawStr);
    const env = accountEnvelopes.find((e) => e.id === withdrawEnvId);
    if (!env || amountCents <= 0 || amountCents > env.balanceCents) return;

    const nextAccounts = data.accounts.map((a) =>
      a.id === selectedAccount.id
        ? { ...a, balanceCents: a.balanceCents - amountCents }
        : a
    );
    const nextEnvelopes = data.envelopes.map((e) =>
      e.id === env.id ? { ...e, balanceCents: e.balanceCents - amountCents } : e
    );
    const entry = addHistory({
      accountId: selectedAccount.id,
      accountName: selectedAccount.name,
      envelopeId: env.id,
      envelopeName: env.name,
      type: 'withdrawal',
      amountCents: -amountCents,
      note: withdrawNote || `Dépense / retrait sur ${env.name}`,
      balanceBeforeCents: selectedAccount.balanceCents,
      balanceAfterCents: selectedAccount.balanceCents - amountCents,
    });

    persist({
      ...data,
      accounts: nextAccounts,
      envelopes: nextEnvelopes,
      history: [entry, ...data.history],
    });
    setWithdrawStr('');
    setWithdrawNote('');
    setModal(null);
  };

  const handleConfirmTransfer = () => {
    if (!selectedAccount || !transferEnvId) return;
    const amountCents = eurosToCents(transferStr);
    const env = accountEnvelopes.find((e) => e.id === transferEnvId && e.mode !== 'other');
    const other = accountEnvelopes.find((e) => e.mode === 'other');
    if (!env || !other || amountCents <= 0) return;

    if (transferDirection === 'toOther' && amountCents > env.balanceCents) return;
    if (transferDirection === 'fromOther' && amountCents > other.balanceCents) return;

    const deltaEnv = transferDirection === 'toOther' ? -amountCents : amountCents;
    const deltaOther = -deltaEnv;

    const nextEnvelopes = data.envelopes.map((e) => {
      if (e.id === env.id) return { ...e, balanceCents: e.balanceCents + deltaEnv };
      if (e.id === other.id) return { ...e, balanceCents: e.balanceCents + deltaOther };
      return e;
    });

    const entry = addHistory({
      accountId: selectedAccount.id,
      accountName: selectedAccount.name,
      envelopeId: env.id,
      envelopeName: env.name,
      type: 'transfer_other',
      amountCents,
      note:
        transferDirection === 'toOther'
          ? `${env.name} → Autres`
          : `Autres → ${env.name}`,
    });

    persist({ ...data, envelopes: nextEnvelopes, history: [entry, ...data.history] });
    setTransferStr('');
    setModal(null);
  };

  const handleCreateEnvelope = () => {
    if (!selectedAccount || !newEnvName.trim()) return;
    const targetVal = parseFloat(newEnvTarget.replace(',', '.')) || 0;
    const env: Envelope = {
      id: uid('env'),
      accountId: selectedAccount.id,
      name: newEnvName.trim(),
      icon: newEnvIcon || '🌱',
      color: '#E0EBE5',
      balanceCents: 0,
      mode: newEnvMode,
      targetCents: newEnvMode === 'fixed' ? Math.round(targetVal * 100) : undefined,
      targetPercent: newEnvMode === 'percentage' ? targetVal : undefined,
      archived: false,
      createdAt: new Date().toISOString(),
    };
    const entry = addHistory({
      accountId: selectedAccount.id,
      accountName: selectedAccount.name,
      envelopeId: env.id,
      envelopeName: env.name,
      type: 'envelope_created',
      amountCents: 0,
      note: `Création de l'enveloppe ${env.name}`,
    });
    persist({ ...data, envelopes: [...data.envelopes, env], history: [entry, ...data.history] });
    setNewEnvName('');
    setNewEnvTarget('');
    setModal(null);
  };

  const handleArchiveEnvelope = (env: Envelope) => {
    if (env.mode === 'other' || env.balanceCents !== 0) return;
    const acc = data.accounts.find((a) => a.id === env.accountId);
    const nextEnvelopes = data.envelopes.map((e) =>
      e.id === env.id ? { ...e, archived: true } : e
    );
    const entry = addHistory({
      accountId: env.accountId,
      accountName: acc?.name ?? '',
      envelopeId: env.id,
      envelopeName: env.name,
      type: 'envelope_archived',
      amountCents: 0,
      note: `Archivage de ${env.name}`,
    });
    persist({ ...data, envelopes: nextEnvelopes, history: [entry, ...data.history] });
  };

  const handleCreateAccount = () => {
    if (!newAccName.trim()) return;
    const balanceCents = Math.max(0, eurosToCents(newAccBalance));
    const acc: Account = {
      id: uid('acc'),
      name: newAccName.trim(),
      type: newAccType,
      balanceCents,
      createdAt: new Date().toISOString(),
    };
    const other: Envelope = {
      id: uid('env-other'),
      accountId: acc.id,
      name: 'Autres',
      icon: '📦',
      color: '#E7E6E1',
      balanceCents,
      mode: 'other',
      archived: false,
      createdAt: new Date().toISOString(),
    };
    persist({
      ...data,
      accounts: [...data.accounts, acc],
      envelopes: [...data.envelopes, other],
    });
    setNewAccName('');
    setNewAccBalance('');
    setModal(null);
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mes-enveloppes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (Array.isArray(parsed.accounts) && Array.isArray(parsed.envelopes)) {
          persist(parsed);
          alert('Sauvegarde importée avec succès.');
        }
      } catch {
        alert('Fichier JSON invalide.');
      }
    };
    reader.readAsText(file);
  };

  // --- RENDU ---
  const depositCentsPreview = eurosToCents(depositStr);
  const autoPreview =
    selectedAccount && depositCentsPreview > 0
      ? computeAutoAllocation(depositCentsPreview, accountEnvelopes)
      : null;

  return (
    <div className="app-shell">
      {!selectedAccount ? (
        <>
          {tab === 'home' && (
            <>
              <div className="header">
                <h1>Mes Enveloppes</h1>
              </div>
              <div className="hero-card">
                <div className="hero-label">Épargne totale</div>
                <div className="hero-amount">{formatEUR(totalSavingsCents)}</div>
              </div>
              <div className="muted" style={{ marginBottom: 8 }}>
                Mes comptes
              </div>
              {data.accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="card account-row"
                  onClick={() => setSelectedAccountId(acc.id)}
                >
                  <div>
                    <div className="account-name">{acc.name}</div>
                    <div className="account-type">{acc.type}</div>
                  </div>
                  <div className="account-balance">{formatEUR(acc.balanceCents)}</div>
                </div>
              ))}
            </>
          )}

          {tab === 'accounts' && (
            <>
              <div className="header">
                <h1>Mes comptes</h1>
                <button className="btn btn-primary" onClick={() => setModal('newAccount')}>
                  + Compte
                </button>
              </div>
              {data.accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="card account-row"
                  onClick={() => setSelectedAccountId(acc.id)}
                >
                  <div>
                    <div className="account-name">{acc.name}</div>
                    <div className="account-type">{acc.type}</div>
                  </div>
                  <div className="account-balance">{formatEUR(acc.balanceCents)}</div>
                </div>
              ))}
            </>
          )}

          {tab === 'history' && (
            <>
              <div className="header">
                <h1>Historique</h1>
              </div>
              <div className="card">
                {data.history.length === 0 ? (
                  <div className="muted">Aucune opération enregistrée pour le moment.</div>
                ) : (
                  data.history.map((h) => (
                    <div key={h.id} className="history-item">
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{h.note}</div>
                        <div className="muted">
                          {h.accountName} · {new Date(h.date).toLocaleDateString('fr-FR')}
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {formatEUR(h.amountCents)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {tab === 'archives' && (
            <>
              <div className="header">
                <h1>Archives</h1>
              </div>
              {archivedEnvelopes.length === 0 ? (
                <div className="card muted">
                  Aucune enveloppe archivée. Seules les enveloppes à 0 € peuvent être archivées.
                </div>
              ) : (
                archivedEnvelopes.map((e) => (
                  <div key={e.id} className="card">
                    <strong>
                      {e.icon} {e.name}
                    </strong>
                    <div className="muted">Solde : {formatEUR(e.balanceCents)}</div>
                  </div>
                ))
              )}
            </>
          )}

          {tab === 'settings' && (
            <>
              <div className="header">
                <h1>Réglages</h1>
              </div>
              <div className="card">
                <div style={{ fontWeight: 600, marginBottom: 6 }}>Sauvegarde locale</div>
                <div className="muted" style={{ marginBottom: 12 }}>
                  Sur iPhone (iOS), les données locales d&apos;une PWA peuvent être effacées par le
                  système. Pense à exporter régulièrement ta sauvegarde JSON.
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn btn-primary" onClick={handleExportJSON}>
                    Exporter JSON
                  </button>
                  <label className="btn btn-ghost" style={{ display: 'inline-block' }}>
                    Importer JSON
                    <input
                      type="file"
                      accept="application/json"
                      style={{ display: 'none' }}
                      onChange={handleImportJSON}
                    />
                  </label>
                </div>
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <div className="header">
            <button className="btn btn-ghost" onClick={() => setSelectedAccountId(null)}>
              ← Retour
            </button>
            <h1>{selectedAccount.name}</h1>
          </div>

          <div className="hero-card">
            <div className="hero-label">{selectedAccount.type}</div>
            <div className="hero-amount">{formatEUR(selectedAccount.balanceCents)}</div>
          </div>

          <div className="actions-bar">
            <button className="btn btn-primary" onClick={() => setModal('deposit')}>
              + Apport
            </button>
            <button
              className="btn btn-danger"
              onClick={() => {
                setWithdrawEnvId(accountEnvelopes[0]?.id ?? '');
                setModal('withdrawal');
              }}
            >
              − Dépense
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                const firstClassic = accountEnvelopes.find((e) => e.mode !== 'other');
                setTransferEnvId(firstClassic?.id ?? '');
                setModal('transfer');
              }}
            >
              ⇄ Autres
            </button>
            <button className="btn btn-accent" onClick={() => setModal('newEnvelope')}>
              + Enveloppe
            </button>
          </div>

          <div className="muted" style={{ marginBottom: 10 }}>
            Pastilles : objectif · réel
          </div>

          <div className="envelope-grid">
            {accountEnvelopes.map((env) => {
              const firstPill =
                env.mode === 'percentage' && env.targetPercent !== undefined
                  ? `${env.targetPercent} %`
                  : '—';
              const secondPill = `${realPercent(env.balanceCents, selectedAccount.balanceCents)} %`;
              return (
                <div key={env.id} className="envelope-card">
                  <div className="env-top">
                    <div className="env-icon" style={{ background: env.color }}>
                      {env.icon}
                    </div>
                    <div className="env-name">{env.name}</div>
                  </div>
                  <div className="env-amount">{formatEUR(env.balanceCents)}</div>
                  <div className="pills">
                    <span className="pill pill-neutral">{firstPill}</span>
                    <span className="pill pill-green">{secondPill}</span>
                  </div>
                  {env.mode !== 'other' && env.balanceCents === 0 && (
                    <button
                      className="btn btn-ghost"
                      style={{ fontSize: 11, padding: '6px 8px' }}
                      onClick={() => handleArchiveEnvelope(env)}
                    >
                      Archiver
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* MODALE APPORT */}
      {modal === 'deposit' && selectedAccount && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Nouvel apport sur {selectedAccount.name}</h2>
            <div className="field">
              <label>Montant (€)</label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="ex: 500"
                value={depositStr}
                onChange={(e) => setDepositStr(e.target.value)}
              />
            </div>
            <div className="actions-bar">
              <button
                className={`btn ${allocMode === 'auto' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setAllocMode('auto')}
              >
                Toutes les enveloppes
              </button>
              <button
                className={`btn ${allocMode === 'custom' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setAllocMode('custom')}
              >
                Personnalisé
              </button>
            </div>

            {allocMode === 'auto' && autoPreview?.error && (
              <div className="error-box">{autoPreview.error}</div>
            )}

            {allocMode === 'auto' && autoPreview && !autoPreview.error && (
              <div className="card">
                <div className="muted" style={{ marginBottom: 8 }}>
                  Récapitulatif avant confirmation
                </div>
                {accountEnvelopes.map((e) => {
                  const add = autoPreview.allocations[e.id] ?? 0;
                  if (add === 0) return null;
                  return (
                    <div key={e.id} className="history-item">
                      <span>
                        {e.icon} {e.name}
                      </span>
                      <strong>+{formatEUR(add)}</strong>
                    </div>
                  );
                })}
              </div>
            )}

            {allocMode === 'custom' && (
              <div className="card">
                {accountEnvelopes.map((e) => (
                  <div key={e.id} className="field">
                    <label>
                      {e.icon} {e.name} (€)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customAllocs[e.id] ?? ''}
                      onChange={(ev) =>
                        setCustomAllocs({ ...customAllocs, [e.id]: ev.target.value })
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={handleConfirmDeposit}
            >
              Confirmer l&apos;apport
            </button>
          </div>
        </div>
      )}

      {/* MODALE DÉPENSE */}
      {modal === 'withdrawal' && selectedAccount && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Dépense / retrait réel</h2>
            <div className="field">
              <label>Enveloppe débitée</label>
              <select value={withdrawEnvId} onChange={(e) => setWithdrawEnvId(e.target.value)}>
                {accountEnvelopes.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({formatEUR(e.balanceCents)})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Montant (€)</label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="ex: 300"
                value={withdrawStr}
                onChange={(e) => setWithdrawStr(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Note (optionnel)</label>
              <input
                type="text"
                placeholder="ex: Canapé"
                value={withdrawNote}
                onChange={(e) => setWithdrawNote(e.target.value)}
              />
            </div>
            <button
              className="btn btn-danger"
              style={{ width: '100%' }}
              onClick={handleConfirmWithdrawal}
            >
              Confirmer la dépense
            </button>
          </div>
        </div>
      )}

      {/* MODALE TRANSFERT AUTRES */}
      {modal === 'transfer' && selectedAccount && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Mouvement via Autres</h2>
            <div className="field">
              <label>Sens du mouvement</label>
              <select
                value={transferDirection}
                onChange={(e) => setTransferDirection(e.target.value as 'toOther' | 'fromOther')}
              >
                <option value="toOther">Enveloppe → Autres</option>
                <option value="fromOther">Autres → Enveloppe</option>
              </select>
            </div>
            <div className="field">
              <label>Enveloppe concernée</label>
              <select value={transferEnvId} onChange={(e) => setTransferEnvId(e.target.value)}>
                {accountEnvelopes
                  .filter((e) => e.mode !== 'other')
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name} ({formatEUR(e.balanceCents)})
                    </option>
                  ))}
              </select>
            </div>
            <div className="field">
              <label>Montant (€)</label>
              <input
                type="text"
                inputMode="decimal"
                value={transferStr}
                onChange={(e) => setTransferStr(e.target.value)}
              />
            </div>
            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={handleConfirmTransfer}
            >
              Confirmer le mouvement
            </button>
          </div>
        </div>
      )}

      {/* MODALE NOUVELLE ENVELOPPE */}
      {modal === 'newEnvelope' && selectedAccount && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Nouvelle enveloppe</h2>
            <div className="field">
              <label>Nom</label>
              <input value={newEnvName} onChange={(e) => setNewEnvName(e.target.value)} />
            </div>
            <div className="field">
              <label>Icône (emoji)</label>
              <input value={newEnvIcon} onChange={(e) => setNewEnvIcon(e.target.value)} />
            </div>
            <div className="field">
              <label>Mode</label>
              <select
                value={newEnvMode}
                onChange={(e) => setNewEnvMode(e.target.value as EnvelopeMode)}
              >
                <option value="percentage">Pourcentage (%)</option>
                <option value="fixed">Montant fixe (€)</option>
                <option value="manual">Manuelle</option>
              </select>
            </div>
            {newEnvMode !== 'manual' && (
              <div className="field">
                <label>{newEnvMode === 'percentage' ? 'Pourcentage (%)' : 'Objectif (€)'}</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={newEnvTarget}
                  onChange={(e) => setNewEnvTarget(e.target.value)}
                />
              </div>
            )}
            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={handleCreateEnvelope}
            >
              Créer l&apos;enveloppe
            </button>
          </div>
        </div>
      )}

      {/* MODALE NOUVEAU COMPTE */}
      {modal === 'newAccount' && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Nouveau compte</h2>
            <div className="field">
              <label>Nom du compte</label>
              <input value={newAccName} onChange={(e) => setNewAccName(e.target.value)} />
            </div>
            <div className="field">
              <label>Type</label>
              <input value={newAccType} onChange={(e) => setNewAccType(e.target.value)} />
            </div>
            <div className="field">
              <label>Solde initial (€)</label>
              <input
                type="text"
                inputMode="decimal"
                value={newAccBalance}
                onChange={(e) => setNewAccBalance(e.target.value)}
              />
            </div>
            <button
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={handleCreateAccount}
            >
              Créer le compte
            </button>
          </div>
        </div>
      )}

      {/* NAVIGATION */}
      <nav className="bottom-nav">
        <button
          className={`nav-item ${tab === 'home' && !selectedAccount ? 'active' : ''}`}
          onClick={() => {
            setSelectedAccountId(null);
            setTab('home');
          }}
        >
          <span>🏠</span>
          <span>Accueil</span>
        </button>
        <button
          className={`nav-item ${tab === 'accounts' && !selectedAccount ? 'active' : ''}`}
          onClick={() => {
            setSelectedAccountId(null);
            setTab('accounts');
          }}
        >
          <span>🏦</span>
          <span>Comptes</span>
        </button>
        <button
          className={`nav-item ${tab === 'history' && !selectedAccount ? 'active' : ''}`}
          onClick={() => {
            setSelectedAccountId(null);
            setTab('history');
          }}
        >
          <span>🕘</span>
          <span>Historique</span>
        </button>
        <button
          className={`nav-item ${tab === 'archives' && !selectedAccount ? 'active' : ''}`}
          onClick={() => {
            setSelectedAccountId(null);
            setTab('archives');
          }}
        >
          <span>🗄️</span>
          <span>Archives</span>
        </button>
        <button
          className={`nav-item ${tab === 'settings' && !selectedAccount ? 'active' : ''}`}
          onClick={() => {
            setSelectedAccountId(null);
            setTab('settings');
          }}
        >
          <span>⚙️</span>
          <span>Réglages</span>
        </button>
      </nav>
    </div>
  );
}
