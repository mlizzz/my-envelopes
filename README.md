# My Envelopes — Application personnelle d’épargne par enveloppes

Application web progressive (PWA) locale, conçue principalement pour iPhone, permettant d'organiser et de visualiser son épargne à travers des enveloppes virtuelles **sans déplacer réellement l'argent** entre les comptes bancaires.

## Principes fondamentaux

- **Argent réel inchangé** : les fonds restent sur vos comptes habituels (Livret A, LDDS, compte courant, etc.).
- **Répartition virtuelle stricte** : pour chaque compte, `Solde global = somme des enveloppes`.
- **Comptes indépendants** : aucun transfert virtuel d'un compte à un autre.
- **100 % local & hors ligne** : données stockées dans IndexedDB, aucun backend, aucun compte utilisateur obligatoire, export/import JSON pour les sauvegardes.
- **Calculs exacts** : tous les montants sont manipulés en **centimes entiers** (jamais en nombres flottants).

## Ce que l'application n'est pas

- Pas de suivi détaillé des dépenses quotidiennes.
- Pas de catégorisation automatique des achats.
- Pas de budget mensuel obligatoire.
- Pas de connexion bancaire ni de transferts réels.

## Structure du projet

```text
├── README.md
├── DECISIONS.md
├── docs/
│   ├── cahier-des-charges.md
│   ├── regles-financieres.md
│   ├── design.md
│   └── suivi-projet.md
├── src/
│   ├── components/
│   ├── pages/
│   ├── features/
│   ├── services/
│   ├── database/
│   ├── utils/
│   └── styles/
└── tests/
```

## Pile technique envisagée

- **Frontend** : React + TypeScript + CSS personnalisé
- **Stockage local** : IndexedDB
- **Hors ligne** : Service Worker (PWA installable sur iOS)
- **Sauvegarde** : Export / Import au format JSON

> **Note iOS** : sur iPhone, les données locales d'une PWA peuvent être purgées par le système en cas d'inactivité prolongée ou de manque d'espace. Un rappel et un export JSON régulier seront intégrés.

## État d'avancement

Voir [`docs/suivi-projet.md`](docs/suivi-projet.md) pour le détail des phases et [`DECISIONS.md`](DECISIONS.md) pour les décisions validées et ouvertes.
