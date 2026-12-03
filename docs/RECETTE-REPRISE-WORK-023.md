# Reprise numérique et protection des données — Work 023

Le contrôle documentaire utilise les [règles Work 022](TRANSITION-DONNEES-WORK-022.md) et des données exclusivement fictives. Les résultats constituent une preuve de simulation locale. La recette du portail et du staging reste à exécuter.

## Résultats observés et preuves à reproduire

| Cas | Résultat local | Preuve à recueillir sur le candidat |
| --- | --- | --- |
| 01 — Reprise normale | Sept enregistrements et six références valides | Manifeste d'entrée, volumes, relations, rapprochements et identifiant du lot |
| 02 — Rejouer le fichier à l'identique | Sept relectures et zéro création | Même jeu, même périmètre, compteurs avant/après, références inchangées |
| 03 — Identifiant identique, contenu divergent | Divergence mise en exception | Valeurs de référence préservées, révisions et décision du contrôleur tracées |
| 04 — Bénéficiaire potentiellement en double | Similarité mise en exception | Instruction par une personne habilitée, sans rapprochement automatique des identités |
| 05 — Pièce manquante | Dossier mis en exception | Référence de pièce attendue et blocage avant diffusion ou exécution |
| 06 — Autre périmètre | Opération refusée | Réponse générique pour le demandeur, preuve détaillée dans le périmètre d'audit |
| 07 — Mandat expiré puis révoqué | Deux refus | Décision fondée sur le pouvoir en vigueur, y compris entre préparation et validation |
| 08 — Écart comptable | Écart fictif de 500 FCFA mis en instruction | Débit, crédit, support et rapprochement avant/après, aucun mouvement de compensation |
| 09 — Écart de stock | Une unité d'écart isolée | Article, lot, quantité, solde et journal avant/après, aucune sortie imputée |
| 10 — Retour arrière | État simulé restauré à l'identique après anomalie majeure | Manifeste et historique conservés, aucune écriture partielle ni effet secondaire résiduel |

Bilan local : dix cas réussis et neuf exceptions attendues. Les sept enregistrements et six références cibles sont stables après les refus. Les totaux restent à 4 000 FCFA au débit et au crédit avec un stock de huit unités. L'échec critique de reprise a déclenché une restauration exacte. Les jeux et preuves sont conservés dans l'espace privé.

## Critères d'acceptation pour Codex

| Réf. | Comportement attendu | Condition et preuve |
| --- | --- | --- |
| REPRISE-01 | Relier chaque reprise à une source, une famille, un lot et une révision. Une reprise identique ne modifie ni le dossier ni les totaux. | Rejeu et concurrence entre deux opérations fictives, comparer les volumes et l'historique. |
| REPRISE-02 | Isoler les écarts d'identité, de contenu et de pièce. Autoriser l'instruction humaine selon le rôle et le périmètre. | La résolution est indépendante du chargement. Un utilisateur hors périmètre ne voit pas la donnée protégée dans le détail, l'export ou la notification. |
| REPRISE-03 | Revalider mandat et ciblage à la confirmation. Si le pouvoir a expiré ou est révoqué, refuser et préserver le dossier. | Révocation entre sélection et confirmation. Attester le refus et l'absence d'effet métier. |
| REPRISE-04 | Rapprocher volumes, références, montants et quantités avant libération. Un écart reste visible jusqu'à instruction. | Maintenir le stock et les agrégats de référence. Exiger une preuve d'échec, de retour arrière et de reprise sur la nouvelle révision. |
| DONNEES-01 | Diffuser des références opérationnelles plutôt que des données nominatives là où seule la référence est nécessaire. Isoler dossiers sensibles, habilitations et archivage. | Vérifier rapports, notifications, exports et reprise hors connexion avec les profils autorisés et refusés. |
| DONNEES-02 | L'inscription assistée accepte l'absence de courriel et de smartphone. Prévoir notice versionnée, preuve distincte lorsque le consentement est requis, et traitement des droits. | Scénario visiteur assisté, changement de session et retrait d'accès. Aucune donnée tierce dans les réponses ou exports. |
| DONNEES-03 | Cartographier par service et environnement les données traitées, les accès, les lieux, les sous-traitants, la conservation et la suppression. | Qualification APDP et visa compétent selon le traitement, y compris transferts lorsque applicables. Conserver les actes et configurations dans l'espace privé. |

Rattachements à maintenir : parcours intermodules, habilitations et révocation, pièces originales, pilotage des agrégats Finance (#213) et distributions/stock (#214). Les acquis de **237 critères** sont préservés. #151, #152, #153 et DS003-A restent ouverts. Clôtures suspendues. Aucun essai staging n'a été exécuté.
