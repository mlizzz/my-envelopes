# Cahier des charges fonctionnel — My Envelopes

## 1. Objectif
Offrir une application personnelle simple, esthétique, fluide sur iPhone et fiable sur les calculs, permettant d'organiser son épargne par enveloppes virtuelles rattachées à ses comptes bancaires réels.

## 2. Comptes bancaires
Chaque compte possède :
- Un nom (ex : `Livret A`, `LDDS`, `Compte courant`).
- Un type de compte.
- Un solde global (en centimes entiers).
- Une enveloppe système obligatoire **Autres / À répartir**.
- Zéro ou plusieurs enveloppes classiques.

## 3. Enveloppes virtuelles
Chaque enveloppe possède :
- Un nom, une icône, une couleur (optionnelle).
- Un solde (en centimes entiers).
- Un mode de répartition :
  1. **En pourcentage** : reçoit une part des nouveaux apports selon un poids défini.
  2. **À montant fixe** : possède un montant cible en euros. Une fois atteinte, elle ne reçoit plus automatiquement d'argent.
  3. **Manuelle** : exclue de toute répartition automatique.

## 4. Opérations et historique
Toutes les opérations sont explicites, confirmées par l'utilisateur et journalisées dans l'historique :
- Date et heure.
- Compte concerné.
- Enveloppe(s) concernée(s).
- Type d'opération (apport, affectation, mouvement interne, ajustement, retrait/dépense, modification).
- Montant.
- Soldes avant / après (si pertinent).

## 5. Sauvegarde et portabilité
- Stockage local via IndexedDB.
  
- Export complet au format JSON.
- Import / restauration JSON avec vérification d'intégrité des soldes.
- Fonctionnement hors ligne après chargement initial (Service Worker).
