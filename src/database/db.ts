import { AppData } from '../types';

const DB_NAME = 'my_envelopes_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const KEY = 'main';

export const DEFAULT_DATA: AppData = {
  version: 1,
  accounts: [],
  envelopes: [],
  history: [],
};

export const DEMO_DATA: AppData = {
  version: 1,
  accounts: [
    {
      id: 'acc-livret-a',
      name: 'Livret A',
      type: 'Épargne',
      balanceCents: 500000,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'acc-ldds',
      name: 'LDDS',
      type: 'Épargne',
      balanceCents: 150000,
      createdAt: new Date().toISOString(),
    },
  ],
  envelopes: [
    {
      id: 'env-voyages',
      accountId: 'acc-livret-a',
      name: 'Voyages',
      icon: '✈️',
      color: '#D8E6DF',
      balanceCents: 100000,
      mode: 'percentage',
      targetPercent: 25,
      archived: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'env-mariage',
      accountId: 'acc-livret-a',
      name: 'Mariage',
      icon: '💍',
      color: '#EFE3DC',
      balanceCents: 150000,
      mode: 'percentage',
      targetPercent: 20,
      archived: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'env-voiture',
      accountId: 'acc-livret-a',
      name: 'Voiture',
      icon: '🚗',
      color: '#DCE4EC',
      balanceCents: 100000,
      mode: 'fixed',
      targetCents: 500000,
      archived: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'env-meubles',
      accountId: 'acc-livret-a',
      name: 'Meubles',
      icon: '🛋️',
      color: '#EBE6D5',
      balanceCents: 100000,
      mode: 'percentage',
      targetPercent: 30,
      archived: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'env-autres-la',
      accountId: 'acc-livret-a',
      name: 'Autres',
      icon: '📦',
      color: '#E7E6E1',
      balanceCents: 50000,
      mode: 'other',
      archived: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'env-autres-ldds',
      accountId: 'acc-ldds',
      name: 'Autres',
      icon: '📦',
      color: '#E7E6E1',
      balanceCents: 150000,
      mode: 'other',
      archived: false,
      createdAt: new Date().toISOString(),
    },
  ],
  history: [],
};

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAppData(): Promise<AppData> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(KEY);
      req.onsuccess = () => resolve(req.result ?? DEFAULT_DATA);
      req.onerror = () => resolve(DEFAULT_DATA);
    });
  } catch {
    return DEFAULT_DATA;
  }
}

export async function saveAppData(data: AppData): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(data, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
