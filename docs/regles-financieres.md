# Règles financières et intégrité des calculs

## 1. Invariant absolu
Pour chaque compte $C$, après chaque opération validée :

$$\text{Solde global}(C) = \sum_{e \in \text{Enveloppes}(C)} \text{Solde}(e)$$

Aucun solde d'enveloppe (y compris **Autres**) ne peut être négatif.

## 2. Unité de calcul
- Tous les montants sont stockés et calculés en **centimes entiers** (`1 € = 100`).
- Aucun calcul monétaire en virgule flottante.
- Les divisions de pourcentage ou de proportionnalité doivent gérer explicitement le reste entier en centimes (règle définitive à valider dans `DECISIONS.md` — `O-02`).

## 3. Mouvements internes
- Transferts inter-comptes : **interdits**.
- Transferts directs entre enveloppes classiques : **interdits**.
- Seule passerelle autorisée : `Enveloppe classique ↔ Autres` au sein du même compte.
- Un mouvement interne ne modifie jamais le solde global du compte.

## 4. Répartition d'un nouvel apport

### Option 1 — Personnalisée
- L'utilisateur choisit les enveloppes et les montants à affecter.
- Le total affecté ne peut jamais dépasser le montant de l'apport.
- Le reliquat éventuel peut être envoyé dans **Autres**.
- Validation obligatoire via un récapitulatif avant écriture.

### Option 2 — Toutes les enveloppes (automatique)
1. **Enveloppes à montant fixe** :
   - Calculer le manque pour chacune : $\max(0, \text{Objectif} - \text{Solde})$.
   - Si l'apport couvre tous les manques : les remplir à leur objectif et passer à l'étape 2 avec le reste.
   - Si l'apport est insuffisant : répartir proportionnellement aux montants manquants.
   - Si une enveloppe dépasse déjà son objectif (suite à une baisse d'objectif), ne jamais retirer l'excédent.
2. **Enveloppes en pourcentage** :
   - Si la somme des pourcentages $> 100\%$, bloquer et signaler une configuration invalide.
   - Répartir le montant restant selon les pourcentages définis.
   - Si la somme $< 100\%$, le reliquat va dans **Autres**.
3. **Enveloppes manuelles** : reçoivent `0`.
4. **Confirmation** : proposition affichée avant validation finale.

## 5. Calcul des pourcentages affichés
- **Pourcentage objectif** : défini par l'utilisateur (pour les enveloppes en mode Pourcentage).
- **Pourcentage réel** :

$$\text{Pourcentage réel} = \frac{\text{Solde de l'enveloppe}}{\text{Solde total du compte}} \times 100$$

- **Protection division par zéro** : si `Solde total du compte == 0`, le pourcentage réel affiché est `0 %`.