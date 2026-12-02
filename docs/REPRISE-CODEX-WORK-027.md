# Reprise Codex — ordre de livraison Work 027

Complément à la [transmission Work 018–026](TRANSMISSION-CODEX-WORK-026.md). Les étapes hors Finance peuvent progresser avec des contrats de données fictifs. Vérifier l’ascendance et les chemins exposés du candidat avant de conclure à la présence d’une fonction. Dernier relevé GitHub : #214.

| Ordre | Livrable utilisable et dépendances | Point de départ et preuve de sortie |
| --- | --- | --- |
| 1 | Candidat commun, références, profils fictifs et verrouillage des commandes réelles. Établir SHA, artefacts, route, environnement, révision et fournisseurs d’identité. | #210 apporte un candidat consolidé et des artefacts documentés. Vérifier la présence de #211–#214 par comparaison avant essais. Distinguer tests locaux, émulateur, accès utilisateur et recette distante. |
| 2 | Secrétariat : organe, courriers, GED, mandats, décisions signées, autorisation d’exécution séparée. Dépend de 1 et des preuves de pouvoir et d’original. | #208/#209 parcours locaux; #211 interface institutionnelle authentifiée et services testés. R019-01 et TRANS-05 : révocation et pièce remplacée refusées à la confirmation. |
| 3 | Programmes, bénéficiaires et volontaires : activité/lot, saisie unique, inscription assistée, sélection, affectation et présence. Dépend de 1 et des droits issus de 2. | #200 protections des présences; #212 service interne avec doubles, activation non acquise. R019-02 et A01–A13 applicables. Prouver usage sans courriel ou smartphone, contrôle doublons, ciblage données et reprise réseau. |
| 4 | Réception, stock et distribution : relier lot, instruction d’aide, quantités, preuve de remise et rapport. Dépend de 3, référentiels et règles de valorisation à viser. | #214 service transactionnel sur émulateur. R019-04 et F27-06 : rejouer reçu et sortie, refuser stock insuffisant, instruire retours sans exposer le dossier nominatif. |
| 5 | Finance : parité et restitutions de travail, lettrage, actifs, fonds affectés, valorisation conditionnelle et budgets. Démarrer en parallèle sur données fictives avec 1; intégrer ensuite 2–4. | #175/#185/#192 registre et approbation sur émulateur; #207/#213 projections et rapprochements. Réutiliser ces preuves à leur SHA. [FIN-01–16](FINANCE-IMPLEMENTATION-WORK-026.md), R019-03, T25 et F27. Garder le recalcul complet, l’écart de 500 et les clôtures suspendues. |
| 6 | Dossier et rapport par programme : budget, exécution, présences, stocks, dépenses, justificatifs, accès et export agrégé. Dépend de la recette opérationnelle 3 à 5. | Preuve d’un parcours intégral en données fictives et sur environnement attesté, avec les rôles Secrétariat, terrain et Finance. Une sortie de rapport ne vaut ni validation ni publication. |

## Jeux d’essai Finance

Le [fichier de données fictives F27](fixtures/finance-work-027.json) fournit les entrées, attendus et résultats d’une simulation documentaire reproductible. Les sept cas ont été calculés hors produit. Capturer sur le candidat les rôles habilités, la révision, le contrôle des refus et le lien aux pièces. Les valeurs fictives n’attestent aucune opération WAT.

| Cas | Recette à reproduire |
| --- | --- |
| F27-01 | Créance 10 000 : règlement partiel 6 000, solde 4 000, règlement final 4 000, rejeu sans effet puis refus d’un excédent. |
| F27-02 | Immobilisation : dotation 10 000 par mois dans l’hypothèse fictive, cumul 30 000 et net 90 000; éviter le double comptage. |
| F27-03 | Fonds 100 000, dépense admissible 67 000, reliquat 33 000; refuser hors objet et dépassement. |
| F27-04 | Six heures de volontariat, valorisation indicative 9 000; aucun effet paie ou trésorerie. |
| F27-05 | Rapprocher banque, caisse et portefeuille à même date/révision. L’écart bancaire de 500 demeure ouvert sans régularisation, 552 SMT sous visa. |
| F27-06 | Entrée de 20 unités, sortie de 7, rejeu stable à 13, dépassement refusé et retour documenté de 2, solde 15. |
| F27-07 | Recalcul intégral depuis le journal fictif T25 : débit et crédit 24 000, actif et passif 15 000, résultat de travail SN et SMT 4 000. Une remise interne est exclue des recettes. Export définitif bloqué. |

Les qualifications des 118 couples sont inchangées. Aucune recette produit n’a été déclarée exécutée au lot 027. #151, #152, #153 et DS003-A restent ouverts. Les dépendances administratives et les visas exigés restent suivis dans l’espace privé.

## Point de reprise du lot 037

[Audit et reprise 037](REPRISE-ET-RECETTE-WORK-037.md). Les quatre têtes #211 à #214 sont sœurs au parent 544661b. Préserver d’abord le travail local interrompu, comparer les apports, puis produire et attester Web et Android au SHA commun. Le dossier qualifie les six livraisons, le périmètre pilote, les onze parcours et la conservation des preuves. Les prérequis financiers et institutionnels demeurent applicables.
