# Recette Work — lot institutionnel 002

Préparation sur données fictives. Les cas restent à exécuter sur un SHA et un environnement de recette identifiés.

| Cas et référence | Préconditions et données fictives | Résultat attendu | Preuve |
|---|---|---|---|
| W002-01 · D03 | Dossier historique, une dépense attestée par relevé et une autre déclarée sans pièce | Qualités de preuve distinctes; export historique séparé et aucun import automatique | Export expurgé et journal du traitement |
| W002-02 · D04/D09 | Don fictif d’un dirigeant et réceptionnaire distinct; estimation et preuve de valeur séparées | Inventaire avec statut en attente de valorisation; aucune auto-validation | Fiche, PV fictif et date du contrôle |
| W002-03 · D05/D10 | Solde déclaré différent du relevé rapproché | Écart visible; validation d’ouverture suspendue jusqu’à justification | Rapprochement et justification |
| W002-04 · D06 | Cotisation annuelle fictive approuvée; versement partiel avant échéance | Un reçu, reste dû distinct, aucune sanction automatique | Reçu, journal et état membre |
| W002-05 · D13/D15 | Deux offres fictives, une exception et un financement espéré | Exception motivée et traçable; engagement distinct du scénario budgétaire | Dossier achat, versions budget et décision |
| W002-06 · D01/D18 | Projet de résolution, organe compétent fictif, vote et PV en attente | Proposition visible comme brouillon; le paramétrage officiel attend la décision prouvée | Historique des états et autorité attestée |
| W002-07 · D22 / #151 / #156 / DS003-A | Compte fictif, réflexion récente et indisponibilité temporaire de la lecture locale pendant la reprise | La file reste récupérable. Après confirmation et reprise, l’état visible correspond à la réflexion récente; vérifier après rechargement | Enregistrement de l’écran, résultat de reprise et SHA |
| W002-08 · D20 / #152 | Transition entre deux profils fictifs qui n’ont pas le même périmètre | Les détails et impressions de la session précédente ne sont plus visibles | Captures avant/après et compte de recette |
| W002-09 · D11–D12 / #153 | Période fictive avec opération en attente | La demande de clôture est refusée avec motif; les écritures restent inchangées | Journal, motif et état avant/après |

## État des preuves techniques lues

- #149 : couverture de régression service worker, avec TODO distincts. #150 : mise en œuvre du cache v7. #154 : complément de construction/validation empilé sur #150. #155 : changement du déclenchement CI, à contrôler indépendamment et sur la base appropriée. Les descriptions ne constituent pas une recette métier.
- #151, #152 et #153 étaient ouverts à la lecture. #156 apporte une première protection sur la lecture de file; sa description annonce 24 tests locaux. DS003-A reste ouvert et doit être reproduit sur la source réelle. Les essais de staging, concurrence et résultat visible après reprise restent à documenter.
- Les entrées validées et mises en production exigent une preuve propre, distincte de la préparation documentaire.
