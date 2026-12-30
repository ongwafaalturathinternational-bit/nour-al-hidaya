# Contrôle financier V93 et conservation des files Nour

## Finance

Ouvrir **Finance → Contrôle du journal et des rapprochements** et choisir l’exercice. La rubrique utilise les droits de lecture du journal et les collections déjà chargées. Les filtres d’affichage du journal ne réduisent pas les totaux. Un gestionnaire de périodes sans lecture du journal ne voit pas le contrôle.

1. Examiner les opérations, transferts et rapprochements en attente. Les écritures soumises restent hors solde.
2. Comparer les trois montants, le net et les cinq décomptes à l’archive. Un écart positif indique un journal supérieur à l’archive. Une valeur non comparable ou une archive absente ne vaut jamais zéro.
3. Pour chaque rapprochement validé, examiner la variation du solde à la même date et la différence avec le relevé. Une écriture rétroactive peut expliquer une variation. Le rapport ne modifie aucun rapprochement.
4. Ouvrir une opération sans référence ou dont l’empreinte apparaît plusieurs fois parmi les opérations validées, y compris les autres exercices chargés. Examiner le justificatif original dans le détail. Une pièce commune appelle une vérification humaine.

La lecture repose sur plusieurs requêtes. Des changements simultanés sont possibles. En cas d’écart, actualiser en ligne avant toute instruction comptable. Les données en cache ou en attente de validation empêchent la comparaison. Une date ou un exercice incohérent bloque le calcul. Aucune certification de solde, signature ou clôture.

## Traçabilité

- #252 et issue #153 · scripts/recette-controle93.cjs compare les données fictives du navigateur au calcul de register-balances.mjs. Deux erreurs de même montant sur les recettes et les dépenses sont signalées malgré un net exact. Les fonctions closeAccount et closePeriod restent suspendues. La transaction atomique et le contrôle de concurrence demeurent réservés à l’émulateur.
- #247 · closure-firestore.mjs exige un émulateur local et contrôle sa configuration avant la transaction. #213 · register-firestore.mjs appelle compareRegisterCounters et refuse une divergence avant écriture. Ces modules ne sont pas publiés avec le Web.
- #156 · readStoredQueue en mode strict et flushQueuedWrites préservent les files lorsque le stockage est illisible. #110 · loadFirebaseProgress et loadFirebaseLearning transmettent la génération de session même après erreur de lecture. #111 · le test de reconnexion du même compte couvre le rejet des réponses tardives. Aucune restauration des branches initiales.

[PR #372](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/372) · [Qualification Firebase](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52671479610)

[Réception Web V93](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52671793826) · 6947f2e8-d944-4d16-a1fc-faa06e0945ec. Les scripts Finance et le bloc de traitement des files Nour ont été comparés au paquet qualifié. Les 657 tests du lot et le parcours sur émulateurs ont réussi.

## Suite de #252 et de l’issue #153

La [V102](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52763492754) projette la balance sur six colonnes et relie les imputations retenues à la [transcription à relire](Plan-SYCEBNL-V102-relecture.csv). Le fichier est extrait du paquet qualifié. Le code 4555 y figure deux fois comme à la page 89. Les comptes autorisés pour les propositions sont un sous-ensemble explicite. Les lignes en attente ne sont pas des comptes officiels. Le contrôle atomique de clôture et le rapport de reconstruction #207 restent exclus de la publication.
