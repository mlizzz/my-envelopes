# Journal des décisions — My Envelopes

Ce document trace les décisions fonctionnelles, financières et techniques validées, ainsi que celles qui restent à trancher avant le développement.

## Décisions validées

| ID | Catégorie | Décision |
| :--- | :--- | :--- |
| D-01 | Comptes | Les comptes bancaires sont strictement indépendants. Aucun transfert entre comptes. |
| D-02 | Enveloppes | Aucun transfert direct entre enveloppes classiques (ex : `Voyages → Mariage` interdit). |
| D-03 | Passerelle | L'enveloppe spéciale **Autres / À répartir** est l'unique passerelle entre enveloppes classiques d'un même compte. |
| D-04 | Pourcentages | Les pourcentages ne rééquilibrent jamais automatiquement les soldes existants. Ils s'appliquent uniquement aux nouveaux apports. |
| D-05 | Apports | Chaque nouvel apport demande systématiquement une décision d'affectation explicite et confirmée. |
| D-06 | Modes d'apport | Deux choix lors d'un apport : **Répartition personnalisée** ou **Toutes les enveloppes**. |
| D-07 | Priorité auto | Les enveloppes à **montant fixe** sont prioritaires lors d'une répartition automatique. |
| D-08 | Apport insuffisant | Si l'apport est insuffisant pour combler les enveloppes fixes, il est réparti proportionnellement aux sommes manquantes. |
| D-09 | Reliquat | Les reliquats non affectés peuvent aller dans **Autres**. |
| D-10 | UI Cartes | Chaque carte enveloppe affiche deux petites pastilles de pourcentage sans libellé (neutre = objectif, vert = réel). Pas de barre de progression ni de jauge. |
| D-11 | Design | Palette crème (`#F4F3EF`), vert profond (`#253B32`), vert accent (`#527B65`) et teintes pastel douces. |
| D-12 | Concept | L'argent reste réellement sur les comptes bancaires ; l'application est uniquement un suivi virtuel. |
| D-13 | Périmètre | Pas de gestion de budget mensuel ni de suivi des dépenses quotidiennes. |
| D-14 | Technique | PWA locale installable sur iPhone (React, TypeScript, IndexedDB, Service Worker, export/import JSON). |
| D-15 | Précision | Tous les calculs financiers sont effectués en **centimes entiers**. |

## Décisions encore ouvertes (à trancher avant de coder)

| ID | Sujet | Question / Options |
| :--- | :--- | :--- |
| O-01 | Dépenses et retraits réels | Débit direct sur une ou plusieurs enveloppes choisies (Option A) ou passage obligatoire par **Autres** (Option B) ? |
| O-02 | Arrondis résiduels | En cas de centimes restants après une division qui ne tombe pas juste (ex : `100 € / 3`), le reliquat va-t-il systématiquement dans **Autres** ou via la méthode du plus fort reste ? |
| O-03 | Pastille objectif (fixes / manuelles / Autres) | Masquer la première pastille neutre lorsqu'une enveloppe n'a pas de pourcentage objectif défini ? |
| O-04 | Ajustements de solde bancaire à la baisse | Appliquer la même règle que les dépenses réelles (O-01) ? |
| O-05 | Périmètre des Archives | Enveloppes clôturées (solde = 0 €) uniquement, ou également comptes bancaires fermés ? |