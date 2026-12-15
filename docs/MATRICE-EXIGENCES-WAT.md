# Matrice permanente des exigences WAT

V0.1 · 24 novembre 2026. Inventaire des directives accessibles. Les exigences composites sont à scinder à mesure que les preuves sont établies. Les références de directive sont des titres de sources de travail, à rapprocher du cahier des charges officiel lors de la revue de couverture.

Statuts : **à étudier** (analyse à faire), **documenté** (besoin et contexte décrits), **spécifié** (comportement et contrôle attendus), **développé** (preuve GitHub limitée au périmètre cité), **testé** (recette rattachée à un environnement et un SHA), **validé** (visa daté), **mis en production** (déploiement et vérification attestés). Un test CI ne vaut recette métier. Un tiret indique que la preuve ou la PR n’a pas été identifiée sur ce passage. La priorité P1 couvre les prérequis ou risques majeurs et P2 les autres chantiers.

Origines : D1 = cahier des charges et ordre permanent ; D2 = transmission du référentiel et priorité financière ; D3 = approfondissement v0.2 ; D4 = contrôle d’exhaustivité ; D5 = réorganisation des responsabilités et séparation Work/Codex ; D6 = complément de suivi PR. Les numéros de document correspondent au référentiel v0.2. A1–A6 renvoient à [l’addendum](ADDENDUM-ADMINISTRATION-WAT.md). Résultats de recette : aucun résultat métier staging attribué par défaut. Pour ADM-06, CI Firestore relevée dans le journal, transport réel à qualifier. Pour FIN-03, calculs vérifiés sur données fictives, staging à qualifier. Pour NOU-01, tests API partiels déclarés et scénario staging à exécuter.

| ID | Directive | Exigence | Document | Spécification | PR ou preuve | Dépendances / visas | Priorité | Statut | Recette / résultat | Validation nécessaire |
|---|---|---|---|---|---|---|---|---|---|---|
| ADM-01 | D4 | Courrier entrant et sortant | 01,06 | A1 | — | Délégations, GED | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| ADM-02 | D4 | Registres administratifs et institutionnels | 01,06 | A1 | #72–75 métier uniquement | GED | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| ADM-03 | D4 | Accès par organe, service, commission et projet | 08,09 | A2 | — | Annuaire, statuts | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| ADM-04 | D4 | Délégations et pouvoir de signature | 09 | A2 | — | Statuts et règlement intérieur | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| ADM-05 | D4 | Agenda institutionnel consolidé et export téléphone | 01 | A3 | #47, #80 | Registres et visibilité | P1 | développé | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| ADM-06 | D4 | Notifications, rappels et reçus | 01,08 | A3, RECETTE-AGENDA-RECONCILIATION | #48–53, #76–80 | Compte staging, transport | P1 | développé | CI Firestore relevée; transport staging à qualifier | Organe compétent selon statuts et délégations |
| ADM-07 | D4 | Réunions présentielles, virtuelles et hybrides | 01 | A3 | — | Agenda, fournisseur vidéo | P2 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| ADM-08 | D4 | Décisions et suivi de leur exécution | 01 | SPECIFICATIONS-PROCEDURES-ET-MODELES-WAT | — | Registre, agenda | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| ADM-09 | D4 | Tableau de bord de la Présidence | 01,10 | A4 | — | Registres et habilitations | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| ADM-10 | D4 | Réseaux sociaux et communication institutionnelle | 07 | A4 | — | Validation éditoriale | P2 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| ADM-11 | D4 | Échéances administratives, réglementaires et contractuelles | 01,03 | A3 | #47, #80 socle | Responsable et preuve | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| GED-01 | D2–D4 | GED, classement, confidentialité et archivage | 06,08 | EXIGENCES-GED-FINANCE-ACHATS | #36 inventaire | Séries et conservation | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| GED-02 | D2–D4 | Modèles, PDF, QR, numérotation et émission | 11 | SPECIFICATIONS-PROCEDURES-ET-MODELES-WAT, RECETTE-GED-ET-AUTHENTICITE | — | Délégations, GED | P1 | spécifié | Exports Word/PDF vérifiés; émission applicative à qualifier | Organe compétent selon statuts et délégations |
| FIN-01 | D2, D3 | Régime SYCEBNL et plan comptable officiel | 02,12,14,15 | EXIGENCES-GED-FINANCE-ACHATS | #12 socle | Ressources réelles et visa comptable | P1 | documenté | Pas de résultat métier attesté dans ce lot | Trésorerie, professionnel comptable et Présidence selon objet |
| FIN-02 | D2, D3 | Journaux, grand livre, balance, lettrage et états | 02 | EXIGENCES-GED-FINANCE-ACHATS | #12, #71 partiels | Régime, catalogue validé | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Trésorerie, professionnel comptable et Présidence selon objet |
| FIN-03 | D2, D3 | Budget, trésorerie, caisse, Mobile Money et rapprochement | 02 | RECETTE-FINANCE-CONTROLE-BAILLEURS | #12, #70 partiels | Pièces et rapprochement staging | P1 | spécifié | Calculs fictifs vérifiés; staging à qualifier | Trésorerie, professionnel comptable et Présidence selon objet |
| FIN-04 | D2, D3 | Dons, cotisations, subventions, biens en nature et bailleurs | 02,14 | CONTROLES-FINANCE-SYCEBNL-WAT | #12 socle | Conventions et imputations | P1 | spécifié | Cas F-AFFECT et F-NATURE préparés | Trésorerie, professionnel comptable et Présidence selon objet |
| FIN-05 | D2, D3 | Stocks, immobilisations, facturation et obligations Bénin | 02,16 | à préciser par volet | — | Applicabilité fiscale et pièces | P1 | documenté | Pas de résultat métier attesté dans ce lot | Trésorerie, professionnel comptable et Présidence selon objet |
| ACH-01 | D2, D3 | Achats, consultations, fournisseurs et conflits d’intérêts | 03 | EXIGENCES-GED-FINANCE-ACHATS | — | Seuils, délégations et bailleurs | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| ACH-02 | D2, D3 | Accords-cadres, contrats et échéances | 03 | EXIGENCES-GED-FINANCE-ACHATS | — | Visa et calendrier | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Organe compétent selon statuts et délégations |
| MET-01 | D1 | Programmes, projets et rapports | 04 | RECETTE-PROJETS-CLUB-LOT8 | #8, #11, #72–73 | Staging combiné | P1 | développé | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| MET-02 | D1 | Activités, présences et actions sociales | 04 | RECETTE-PROJETS-CLUB-LOT8, périmètre actions sociales à détailler | #10, #44–45, #74 hors actions sociales | Arbitrage #44/#45 | P1 | développé pour activités et présences | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| MET-03 | D1 | Annuaire, membres et volontaires | 05,09 | RECETTE-PROJETS-CLUB-LOT8 | #7, #11, #46 | Droits par rôle | P1 | développé | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| MET-04 | D1 | Club Khuddam : candidatures, vérification et approbation | 05 | RECETTE-PROJETS-CLUB-LOT8 | #20, #40, #84–86 | Comptes fictifs | P1 | développé | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| NOU-01 | D1 | Nour : admission sur site et sans courriel, centralisation | — | RECETTE-NOUR-ADMISSION-ET-PERIMETRES | #22, #54–62, #87–95 partiels | Raccordement staging | P1 | développé | Tests API partiels déclarés; staging à qualifier | Responsable métier; Présidence si décision réservée |
| NOU-02 | D1 | Nour : devoirs, quiz et suivi pédagogique | — | à compléter | #1–3 | Recette apprenant | P2 | développé | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| SEC-01 | D1 | Comptes équipe, vérification et révocation des accès | 08,09 | Recette staging à compléter | #17, #18, #21, #39 | Comptes fictifs et rôles | P1 | développé | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| SEC-02 | D1 | Séparation Firebase/Cloudflare staging et production | 08 | Journal Work | #13–16, #19, #68 | Configuration staging | P1 | développé | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| INT-01 | D4 | Interopérabilité et reprise hors connexion | 08 | A5, RECETTE-NOUR-ADMISSION-ET-PERIMETRES | #37–39, #57–65 socle | Identifiants, droits et connexion | P1 | spécifié | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| INT-02 | D4 | Services externes et alternatives | 07,08 | A6 | — | Conditions, coût total, protection des données | P2 | documenté | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| APP-01 | D1 | PWA et Android | — | Journal Work | #9, #29, #30, #81 | APK staging et appareil | P1 | développé | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| APP-02 | D1 | Trilingue FR/EN/AR, RTL et accessibilité | — | Journal Work | #27, #32, #33, #82–83 | Build combiné, recette terrain | P1 | développé | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| APP-03 | D1, D5 | Vitrine, lancement et maquettes officielles | — | Cahier des charges et réorganisation | #28, #31, #34–35 historiques | Nouvelles maquettes présidentielles | P2 | à étudier | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| GOU-01 | D1, D5 | Séparation Work/Codex et continuité horaire | — | WAT_WORK_PROGRESS | #50 (Work) | Journal et automate existant | P1 | documenté | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |
| GOU-02 | D6 | Consolidation des PR et diagnostic Cloudflare | — | Journal Work | #36, #41, #66 | Contrôles CI et assemblage staging | P1 | documenté | Pas de résultat métier attesté dans ce lot | Responsable métier; Présidence si décision réservée |


## Dossiers à soumettre par domaine

| Domaine | Pièces proposées | Justification et décision attendue | Effet pour WAT Connect |
|---|---|---|---|
| Administration et GED | Manuels 01, 06, 08, 09, addendum A1–A5 et modèles M07–M11 | Documenter le circuit de courrier et le contrôle des pouvoirs. Valider les délégations, la confidentialité et la conservation par série après rapprochement avec les textes en vigueur. | Matrice des habilitations, séries d’émission, tableaux de suivi et rappels. |
| Finance | Manuel 02 et annexes 12, 14–16, contrôles SYCEBNL et modèle M12 | Distinguer suivi de trésorerie et états réglementaires. Déterminer le régime après rapprochement des ressources et conventions. Soumettre nomenclature et imputations au visa professionnel. | Activation des comptes et modèles de clôture uniquement après validation. |
| Achats | Manuel 03, exigences GED/Finance/Achats, modèles M13–M14 | Renforcer la traçabilité du retrait pour conflit d’intérêts et de la réception. Valider les seuils, exceptions et délégations; intégrer les conditions bailleurs. | Contrôles à la consultation, à l’engagement et avant traitement de la facture. |
| Intégrations et communication | Manuel 07 et étude A6 | Comparer coûts, accès et confidentialité. Arbitrage requis avant tout engagement ou compte institutionnel. | Démarrage avec liens et exports autorisés, puis essais fictifs par fournisseur. |

## Directive consolidée du 25 novembre — exigences fonctionnelles neutralisées

| ID | Référence | Besoin | PR ou preuve | Recette et validation | Statut |
|---|---|---|---|---|---|
| FIN-06 | §§ II, V, VII | Séparer les soldes déclarés, constatés et validés. Rapprochement par canal, autorisations distinctes et piste d’audit. | #12, #127 pour accès au contrôle | Vérifier sur données fictives qu’un contrôleur habilité consulte sans autoriser ni modifier. Visa statutaire requis. | spécifié |
| FIN-07 | §§ III, IV, VII | Qualifier les preuves historiques et les entrées patrimoniales, sans import automatique en comptabilité. | Procédures privées | Tester rejet d’un montant uniquement déclaré à l’ouverture. Validation professionnelle. | spécifié |
| MET-05 | § VI | Cotisation annuelle par exercice, décision d’AG, versements, reçu, mise en demeure et décision séparée. | Registre transitoire privé | Tester échéancier et reçu sans suspension automatique. Visa de l’organe compétent. | spécifié |
| FIN-08 | §§ VII, IX | Budget approuvé, scénarios séparés, financement espéré distinct et réalisation issue d’opérations validées. | #12 partiel | Préparer recette scénario/révision/adoption. Visa AG. | spécifié |

## Rapprochement v1.1 / v2.0 — 30 novembre

Les 57 rubriques de recette ont été rapprochées par identifiant CSV/JSON. La décomposition initiale donne 85 sous-critères; les listes composites restent à scinder et les références historiques à compléter. Le rapprochement détaillé avec les 46 articles relève du dossier privé. Les avis de démonstration ne changent pas le statut de recette du portail.

| Exigence existante | Rubriques v2.0 | Contrôle fonctionnel ajouté | Statut |
|---|---|---|---|
| FIN-06, FIN-07 | D03–D05, D09–D10 | Contrôler origine, preuve, dates et revue indépendante avant toute reprise d’un solde déclaré ou d’un bien. | spécifié |
| MET-05 | D06 | Reçu sur encaissement partiel; reste dû distinct; mise en demeure sans suspension automatique. | spécifié |
| FIN-01, FIN-02, FIN-04 | D07–D11 | Contrôler les conditions d’emploi et les états après qualification du régime; dossier de clôture raccordé aux pièces. | approche spécifiée, contenu réglementaire à vérifier |
| FIN-08 | D15 | Prévision par scénario distincte du budget adopté et des réalisations. | spécifié |
| INT-01 | D22, D24 | Après échec de lecture locale, confirmer l’état visible après reprise et vérifier l’identité active. #156 à rapprocher de DS003-A sans présumer la résolution. | recette à exécuter |

## Lot institutionnel 002

Les 57 rubriques v2.0 sont reprises dans un classeur privé avec 237 critères de contrôle, 46 articles et des renvois vers la revue des comptes et états. Les preuves restent à rattacher à chaque résultat. Les scénarios neutralisés [W002-01 à W002-09](RECETTE-WORK-INSTITUTIONNEL-002.md) précisent préconditions, attendus et preuves pour FIN-01 à FIN-08, MET-05, INT-01 et les circuits de gouvernance et d’achat. Statut : spécifié pour ces scénarios; recette non exécutée. DS003-A ouvert.

## Lot institutionnel 003

Les 237 critères privés portent désormais le SHA de référence et un premier lien au fichier ou au domaine technique quand repéré. Fonctions Finance constatées statiquement : registre, caisse, transferts et rapprochement. Budgets, dons et contrôle indépendant partiels. États SN/SMT et double signature non vérifiés. Clôtures compte et exercice suspendues par #159. #151 à #153 et DS003-A restent ouverts pour la recette. Les contrôles CI et artefacts du candidat sont disponibles; déploiement staging du SHA non attesté sur le Worker contrôlé. Reprise des lots non financiers : gouvernance (Présidence, Secrétariat, RH), parcours terrain (Khuddam, Nour, action sociale), opérations (projets, patrimoine, logistique, communication).

## Lot institutionnel 004

Registre privé consolidé sur 237 critères et 57 rubriques. Chaque ligne porte l’origine disponible, l’attendu, la surface au SHA cible quand identifiée et la preuve attendue. Références historiques du cahier global encore à consolider. Dix parcours [I04-01 à I04-10](RECETTE-WORK-INTERMODULES-004.md) couvrent les profils et les principaux liens intermodules. Statut : scénarios spécifiés, recette non exécutée. Les clôtures restent suspendues (#159) et #151–153 ainsi que DS003-A restent ouverts dans la matrice.

## Lot institutionnel 005

Les 237 critères sont conservés. Complément de spécification [gouvernance, clôture et terrain](SPECIFICATIONS-WORK-LOT-005.md); #151–153 et DS003-A restent ouverts. Le contrat de clôture nécessite un visa institutionnel et une recette sur service disponible.

## Lot 005 — complément du 1er décembre

Le cahier global v1.0 et la directive consolidée ont été rapprochés du classeur privé au niveau des 57 rubriques, avec report sur les 237 critères. Le contrôle clause par clause reste à effectuer. Les neuf pages correspondant à l’index des 59 repères OCR ont été consultées visuellement; trois entrées sont des en-têtes ou une note, et les corrections de lecture sont consignées en privé. Les rapprochements d’imputation et la comparaison détaillée des manuels restent ouverts. Voir [le dossier fonctionnel Work](SPECIFICATIONS-WORK-LOT-005.md) pour la clôture, les habilitations et la recette terrain. #151, #152, #153 et DS003-A restent ouverts. Aucun déploiement ni essai distant exécuté par Work.

## Lot institutionnel 006

Référence conditionnelle de recette actualisée au SHA 1e919559a736ac6f18ca225d261e7800052ef149. [Dossiers d’implémentation et cas d’isolation](TRANSMISSION-WORK-006.md). #151, #152, #153 et DS003-A restent ouverts.

## Lot institutionnel 007

[Transmission 007](TRANSMISSION-WORK-007.md) : six rapprochements prioritaires textes/manuels et sept lots fonctionnels ordonnés. En privé : matrice des 237 critères avec six dimensions de preuve et dossier unique d’avis comptable. Modèle Finance recalculé hors staging avec données fictives, résultats vérifiés pour journal, balance, rapprochement et budget. #166 reste le candidat conditionnel; les PR ouvertes consultées n’identifient pas de remplaçant. #151, #152, #153 et DS003-A restent ouverts.

À poursuivre : relier les clauses restantes aux 46 articles et aux manuels après les six écarts documentés, relever les 46 lignes comptables historiques une par une et compléter les lignes SN/SMT avec comptes, pièces et règles. Les exercices et ressources réalisés, inventaire et soldes rapprochés, mandats et PV à jour conditionnent l’avis professionnel et l’adoption. La recette complète des 237 critères requiert des preuves par scénario, dont les essais distants attendent un SHA déployé attesté. Aucune validation déduite de la CI ni modification applicative.

## Lot institutionnel 008

[Avis sur la clôture](AVIS-WORK-CLOTURE-008.md) : six points de contrôle examinés et quatre scénarios supplémentaires spécifiés (C08-01–04). FIN-01, FIN-02, FIN-06 et FIN-07 : preuve fonctionnelle et avis professionnel manquants. #167 : module de décision avec CI Firestore réussie. #168 : modèle transaction/reçu, raccordement distant non attesté. Clôture suspendue. Les autres critères conservent leurs états antérieurs. #151, #152, #153 et DS003-A restent ouverts.

## Lot institutionnel 009

Les 237 critères et statuts sont préservés. Rapprochement privé documenté : 46 articles associés aux manuels applicables, six manuels complétés et 46 lignes historiques qualifiées pour une décision de migration proposée. Le visa des imputations et le raccord aux lignes SN/SMT restent ouverts. #151, #152, #153 et DS003-A restent ouverts.

## Lot institutionnel 010

[Transmission par module](TRANSMISSION-WORK-010.md) : preuves statiques réexaminées sur sept fichiers au SHA du candidat #166. Dix domaines avec état, critères et priorités. #169 apporte un adaptateur de recette de clôture; migration complète et recette métier non démontrées. Les 237 critères restent conservés; les liens de ce lot apportent des preuves documentaires ou statiques. Aucun résultat fonctionnel staging ajouté. #151, #152, #153 et DS003-A restent ouverts.

En privé : dix schémas comptables conditionnels, registre documentaire, dossier de consultation actualisé, archive des six manuels et mentions de statut vérifiées. Reprise : vérifier clause par clause les 46 articles, viser les projets de correction, compléter la cartographie compte–ligne des états et instruire les preuves manquantes avec la Trésorerie et le professionnel. Aucune adoption, activation ni publication.

## Lot institutionnel 011

[Circuits et recette consolidée](RECETTE-ET-CIRCUITS-WORK-011.md) : neuf parcours canoniques, huit profils fictifs, états, champs et restitution des mandats, GED, réunions et autres circuits. Les scénarios portent les familles de critères; le rattachement unitaire et les résultats restent à établir. PR ouvertes relues jusqu’à #170. Les réussites CI attestées par la coordination ne valent pas recette fonctionnelle. #151, #152, #153 et DS003-A restent ouverts, clôture suspendue.

En privé : 166 passages extraits dans les 46 articles avec leurs manuels de référence; vérification de l’application de chaque clause restant ouverte. Six versions v0.3 reliées au registre, porté de 18 à 32 entrées. Dossier de validation par organe et onze écritures fictives équilibrées préparés. Le rapprochement complet compte–ligne SN/SMT, le visa professionnel et la vérification d’exhaustivité au-delà du périmètre contrôlé restent ouverts. Aucun scénario distant exécuté, aucune adoption.

## Lot institutionnel 012

[Compléments de recette](RECETTE-WORK-COMPLEMENTS-012.md) : sept cas et fiche d’exécution; 237 liens documentaires uniques dans le classeur privé, sur les 57 rubriques et onze parcours principaux. Aucune recette staging exécutée. PR ouvertes consultées jusqu’à #173, #171 et #172 rapprochées des cas Finance et Club. #151, #152, #153 et DS003-A restent ouverts; clôture suspendue.

En privé : exercice distinct de sept écritures, montant d’ouverture fictif 100 000, balance finale 148 000 de chaque côté, total bilan 112 000 et résultat de travail 12 000. Vérification arithmétique des onze exemples du lot précédent. Les imputations et les correspondances réglementaires complètes SN/SMT restent à viser. Les 166 passages et 32 entrées du registre sont conservés; aucun nouveau passage toutefois qualifié par confrontation complète aux manuels et au portail. Reprise : comparaison approfondie, preuves par critère et consultation comptable sur pièces. Aucune activation ou décision adoptée.

## Lot institutionnel 013

Revue privée : 12 passages sur 166 confrontés aux sources, aux sections des manuels et aux preuves statiques, 154 à confronter. Onze précisions réparties dans quatre versions de manuel proposées et dossier de validation complété. Quatre correspondances compte–ligne vérifiées sur six contrôlées, deux réservées et cartographie globale toujours ouverte. Les 237 critères, 32 entrées et onze parcours sont conservés. Aucun résultat distant ajouté.

GitHub : #172 vérifie le changement de session du candidat; #173 apporte la preuve technique de concurrence sur l’adaptateur; #174 bloque l’autovalidation, relit les droits et refuse le cumul avec contrôle actif. Ces preuves ne couvrent pas la double signature, le mandat institutionnel ni l’approbation des comptes. Vérifier en recette que signature, avis de contrôle, récusation et autorisation restent distincts. #151, #152, #153 et DS003-A restent ouverts. Clôtures suspendues. Reprise sur les 154 passages restants et les états SN/SMT, indépendamment du staging.

## Lot institutionnel 014

25 nouveaux passages confrontés aux textes, manuels et surfaces ou preuves statiques : 37 sur 166 cumulés, 129 restants. Quatre projets de manuel v0.5, 18 précisions documentaires et dossier de validation complété en privé. Le registre de 32 entrées, les 237 critères et les onze parcours sont préservés.

Quatre nouvelles correspondances vérifiées au niveau du modèle (7041, 521, 6813, 4011), huit vérifications cumulées en comptant les lignes déjà consignées. 552 : regroupement SN et présentation SMT à faire viser. Cartographie exhaustive à poursuivre.

[Règles proposées et critères des neuf voies d’écriture](APPROBATIONS-FINANCE-WORK-014.md). PR ouvertes vérifiées jusqu’à #174. Cinq contrôles transversaux préparés; aucun essai distant exécuté ni visa acquis. #151, #152, #153 et DS003-A restent ouverts. Clôtures suspendues.

## Lot institutionnel 015

64 sur 166 passages confrontés, dont 27 nouveaux. Les 237 critères, 32 entrées documentaires et onze parcours sont conservés. [Complément approbations](APPROBATIONS-FINANCE-WORK-014.md) : preuves du mandat, version du budget et séparation entre préparation, adoption et changement d’état. #151, #152, #153 et DS003-A restent ouverts. Aucune recette distante ajoutée.

## Lot institutionnel 016

29 passages nouveaux confrontés (93 sur 166; 73 restent), 19 précisions en trois projets de manuel v0.7 et dossier de validation complété. Trois correspondances SN supplémentaires au niveau des modèles, 16 cumulées. La présentation SMT du compte 552 reste réservée, rapprochement séparé préservé. Les 237 critères, 32 entrées documentaires et onze parcours sont conservés.

[Transmission Work 016](TRANSMISSION-WORK-016.md) : 27 PR #175–201 revues par fichiers et différences sélectionnées, quatre CI #197 vérifiées au même SHA, six circuits de Secrétariat/GED et huit compléments de recette. Aucun nouvel essai distant exécuté. #201 ajoute #199 et #200; la présence de #198 dans un futur candidat reste à établir. ff09942 n’a pas été consulté ni publié. #151, #152, #153 et DS003-A restent ouverts. Clôtures suspendues. Reprendre sur les 73 passages, les correspondances SN/SMT et les preuves d’exécution à obtenir.

## Lot institutionnel 017

30 passages nouveaux confrontés, 123 sur 166 cumulés, 43 restants. Trois projets v0.8 et 16 précisions rattachées aux passages, avec dossier de validation par organe. Deux correspondances SMT supplémentaires vérifiées au niveau des modèles, 18 cumulées; présentation SMT du compte 552 maintenue sous réserve professionnelle.

[Transmission 017](TRANSMISSION-WORK-017.md) : #198 appartient à l’ascendance de #201 et les fichiers Secrétariat et tests correspondent à #199 selon les preuves Git validées par la coordination. La réserve du lot 016 est levée. #202–204 examinées (listes, documentation et différences de tests); aucune PR postérieure dans le relevé. Cinq étapes rapprochées des six circuits et huit scénarios, critères de projections #203 et quatre compléments de recette hors connexion #204. Aucune exécution distante par Work. 237 critères, 32 entrées, onze parcours et huit scénarios conservés. #151, #152, #153 et DS003-A ouverts; clôtures suspendues. ff09942 confidentiel. Reprise sur les 43 passages, les états SN/SMT et les preuves de recette.

## Lot institutionnel 018

166 passages traités dans le périmètre indexé. Le lot couvre les 43 derniers : 20 dispositions confrontées aux manuels et preuves disponibles, 20 repères structurels et trois mentions documentaires contrôlés. Cela ne vaut ni recette du portail ni adoption. Trois projets v0.9 comportent 16 précisions. Dossier unique : six propositions ou dossiers d’instruction par Présidence, Bureau, AGO et AGE.

Trois correspondances SN au niveau des modèles (101/CA, 102/CB et 106/CE), 21 cumulées. Cartographie détaillée restante et visa professionnel pour les imputations réelles; réserve SMT 552 maintenue. [Dossier consolidé interfaces](DOSSIER-FONCTIONNEL-INTERFACES-WORK-018.md) : huit lots, critères et dépendances, contrôle de parité avant réduction du recalcul. Aucune PR postérieure à #204 dans le relevé. 237 critères, 32 entrées, onze parcours, huit scénarios W016 et quatre contrôles #204 conservés. Aucune exécution distante ajoutée par Work. #151, #152, #153 et DS003-A ouverts. Clôtures suspendues. ff09942 confidentiel. Reprise : viser les propositions, compléter le rapprochement SN/SMT et qualifier les preuves de recette.

## Lot institutionnel 019

Corpus privé : 11 documents candidats v1.0 issus des dernières versions, 14 modèles Word repris, 12 registres éditables, approfondissement des six décisions et fiches pour neuf programmes ou domaines. Archive à 29 éléments sans erreur; classeurs réouverts. Les 166 passages précédemment traités sont préservés. Aucune adoption. Validation par les organes compétents et rapprochement approfondi des procédures en conditions réelles restent ouverts.

Finance : deux correspondances SN supplémentaires au niveau du modèle (103/CC, 13/CH), 23 cumulées; réserve SMT 552 et rapprochement séparé des portefeuilles maintenus. Exercice fictif journal/grand livre/balance/rapprochement et mouvement quantitatif de stock; équilibre vérifié arithmétiquement. Imputations et états définitifs restent à viser; clôtures suspendues.

[Revue et recette Work 019](RECETTE-ET-TRANSMISSION-WORK-019.md) : #205–214 revues sur fichiers et différences ciblées de source et tests; aucune PR postérieure au relevé. Quatre fiches avec données et résultats attendus, zéro essai distant Work. 237 critères, 32 entrées de référence, onze parcours, huit scénarios et quatre contrôles hors connexion préservés. #151, #152, #153 et DS003-A ouverts. ff09942 reste confidentiel. Reprise sur preuves de recette, visas et cartographie réglementaire restante.

## Lot institutionnel 020

Sept simulations documentaires fictives : un dossier administratif et six programmes. Huit modèles Word et douze onglets opérationnels alimentés. Cinq écarts corrigés, quatre reliquats vérifiés et références PV–décision–autorisation et courrier–GED contrôlées. Synthèse des six dossiers de la Présidence et des organes préparée en privé. Durées, pièces, habilitations et numérotation restent à viser avant usage officiel.

Exercice Finance contrôlé : journal, grand livre et balance à 252 000 de chaque côté; 98 000 de trésorerie fictive rapprochée par support. Deux correspondances SN supplémentaires (11/CF, 12/CG), 25 cumulées. Réserve SMT 552 et valorisation des stocks/remises maintenues. Aucun état définitif ni clôture.

[Transmission et données R019](SIMULATIONS-ET-EXIGENCES-WORK-020.md) : cinq exigences d’interface, les quatre fiches enrichies et aucune exécution portail. 166 passages, 237 critères, 32 entrées, onze parcours, huit compléments et quatre contrôles hors connexion conservés. Aucune PR après #214 dans le relevé. #151, #152, #153 et DS003-A ouverts. ff09942 confidentiel. Aucune modification de code. Reprise sur validation des procédures, cartographie SN/SMT et preuves de recette.

## Lot institutionnel 021

Treize anomalies injectées dans neuf registres à partir de la copie du lot 020; treize détectées par les règles de simulation documentaire. Six modèles Word restants renseignés et trois précisions de champs proposées. Six fiches de prise de fonction et règles de série préparées; conservation réglementaire à qualifier, aucune durée inventée.

Finance fictive : cinq écritures additionnelles de correction/rejeu d’annulation, total journal et balance de 266 000 de chaque côté, écart de banque 500 laissé en instruction. Une correspondance SN supplémentaire (19/DC), 26 cumulées au niveau des modèles. 552 SMT, valorisation des remises et imputations restent à viser. Aucune clôture ni état définitif.

[Référentiel et contrôles 021](CONTROLES-ET-DONNEES-WORK-021.md) : sept familles et cas d’acceptation liés aux parcours. Aucun essai portail ou distant exécuté; aucune PR après #214 au relevé. Les 166 passages, 237 critères, 32 entrées, onze parcours, huit compléments, quatre contrôles hors ligne, quatre fiches R019, six décisions et le kit v1.0 sont préservés. #151, #152, #153 et DS003-A ouverts. ff09942 confidentiel. Reprise sur essais attestés, visa des procédures et cartographie restante.

## Lot institutionnel 022

Plan administratif sans portail : sept volets, préparatifs distincts des actes officiels, mesures transitoires sur registres, responsabilités et conditions de reprise. Registre privé : douze fiches d’obligations ou de qualification et seize lignes de calendrier 2027, dont dates statutaires, échéance fiscale sous réserve et fenêtres proposées. Dossier consolidé des six décisions, pièces et autorités. Aucun événement programmé ni acte adopté.

Deux rapprochements SMT au niveau du regroupement HA/note 5 (101 et 102), 28 correspondances cumulées. Réserve 552 et valorisation des distributions maintenues. Écart bancaire fictif de 500 en instruction, sans écriture artificielle. Clôtures suspendues.

[Reprise numérique](TRANSITION-DONNEES-WORK-022.md) : sept familles, contrôles avant et après, exceptions, visas, rapprochement et retour arrière; aucun import réel. Aucune nouvelle PR après #214 dans le relevé. 237 critères, 32 entrées, onze parcours, huit compléments, quatre contrôles hors ligne, quatre fiches R019 et treize cas A01–A13 conservés. #151, #152, #153 et DS003-A ouverts; ff09942 confidentiel. Reprise sur confirmation des pièces institutionnelles, qualification DGI/APDP/CNSS selon activité et recette fictive de la reprise.

## Lot institutionnel 023

| Domaine | Qualification | Preuve et limite |
| --- | --- | --- |
| Reprise et parcours intermodules | 10 cas testés en simulation documentaire. Critères REPRISE-01 à 04 spécifiés pour Codex. | [Résultats et acceptation](RECETTE-REPRISE-WORK-023.md). 9 exceptions attendues, rejeu sans création, restauration exacte. Produit et staging à vérifier. |
| Protection et inclusion | DONNEES-01 à 03 spécifiés. 8 populations documentées, projets de notice et registre. | Formalités APDP, bases, durées et flux réels à qualifier. Parcours assisté préservé. |
| Finance et contrôles | SMT 103 → HA/note 5 et 13 → HB vérifiés au niveau des modèles. | 30 correspondances cumulées; périmètre borné de 118 couples code ou famille et régime, dont 87 à examiner ou écarter et 1 en réserve professionnelle. Pas de validation d’imputation réelle. |
| Administration | 12 fiches de formalités et 10 fiches opérationnelles 2027 préparées. | Situation officielle WAT à établir sur pièces et visas. Dates 2027 candidates, sauf échéance statutaire relevée et échéance fiscale sous réserve. |

Les 237 critères, 166 passages, 32 entrées documentaires, onze parcours, huit compléments, quatre contrôles hors connexion, quatre fiches R019 et treize cas A01–A13 sont préservés. Les points ci-dessus n’attribuent aucun nouveau statut d’acceptation produit aux critères permanents. #151, #152, #153 et DS003-A ouverts. Clôtures suspendues.

## Lot institutionnel 024

| Domaine | Qualification | Preuve et limite |
| --- | --- | --- |
| Formalités et représentation | Dossiers préparatoires enrichis et règles d’activation TRANS-01 et TRANS-05 spécifiées. | Dossier privé et [critères d’acceptation](TRANSITION-INSTITUTIONNELLE-WORK-024.md). L’activation du portail reste à vérifier. |
| Finance historique et supports | TRANS-02, TRANS-03 et TRANS-07 spécifiés. | Reconstitution et rapprochement sur justificatifs, sans coordonnées fictives. Recalcul intégral et suspension des clôtures préservés. |
| Bénévolat et confidentialité | TRANS-04 et TRANS-06 spécifiés. | 8 populations préservées. Qualification des flux et des usages réels à attester avant ouverture concernée. |
| SYCEBNL | 31 couples supplémentaires vérifiés au niveau des modèles, 22 usages historiques écartés avec justification. | Sur 118 couples, 61 vérifiés, 22 écartés pour leur sens historique, 34 à examiner, 1 en réserve (552 SMT). Aucun montant ni imputation réelle validés. |

Les 237 critères, les 32 entrées, les parcours et les preuves du lot 023 restent acquis. Les cas TRANS-01 à TRANS-07 sont préparés pour le produit. #151, #152, #153 et DS003-A restent ouverts.

## Lot institutionnel 025

| Domaine | Preuve et qualification |
| --- | --- |
| Formalités et mandats | Revue privée de cinq transmissions dont un doublon identique. Actualisation des formalités et des six dossiers de décision selon la portée des pièces. Aucun acte externe effectué. |
| Contrôles transitoires | [8 cas simulés et 4 groupes de règles](RECETTE-TRANSITOIRE-WORK-025.md), rattachement à TRANS-01 à TRANS-07. Portail et staging non testés. |
| Cartographie | 118 couples, dont 71 vérifiés au niveau des modèles, 15 conditionnels, 7 sous visa dont 552 SMT, 3 sans ligne directe et 22 usages historiques déjà écartés du mapping direct. |
| Chaîne Finance | Journal et balance fictifs à 24 000 FCFA de chaque côté. Bilan et résultat fictifs cohérents. Écart bancaire fictif de 500 maintenu en instruction. Recalcul intégral conservé et états définitifs suspendus. |

Les 237 critères, 32 références, onze parcours et acquis précédents restent préservés. Les essais documentaires n’attribuent aucun nouveau statut d’acceptation du produit. #151, #152, #153 et DS003-A restent ouverts.

## Lot institutionnel 026

| Domaine | Qualification et preuve |
| --- | --- |
| Finance | [FIN-01 à FIN-16](FINANCE-IMPLEMENTATION-WORK-026.md) spécifiés, 15 règles conditionnelles détaillées. Les statuts des 118 couples sont inchangés. Les preuves existantes du registre, de l’approbation et des agrégats sont réutilisées selon leur SHA et environnement. |
| Dossiers institutionnels | Portée des actes existants relevée dans l’espace privé; seules les pièces complémentaires et les questions de visa sont inscrites. Aucun changement d’état administratif déduit. |
| Programmes et éditorial | Neuf fiches 2027 et quatorze blocs trilingues candidats. Chiffrages, preuves et validations requises avant engagement ou diffusion. |
| Recette et transmission | [Index Work 018–026](TRANSMISSION-CODEX-WORK-026.md), conservation de R019, A01–A13, REPRISE, DONNEES, TRANS et T25. Aucune nouvelle recette de produit ni validation institutionnelle déclarée. |

Les 166 passages, 237 critères, 32 références, onze parcours et preuves des lots antérieurs sont préservés. #151, #152, #153 et DS003-A restent ouverts.

## Lot institutionnel 027

| Domaine | Qualification et preuve |
| --- | --- |
| Programmes | Plan d’action candidat regroupant les neuf fiches; préparation Ramadan avec conditions de passage et calendrier relatif. Budget sur 27 postes × trois scénarios, chiffrages et financements à documenter. |
| Partenariats | Cadre candidat pour huit catégories de ressources et quatre modèles éditables trilingues, sans sollicitation. |
| Finance | [Sept jeux fictifs recalculés](fixtures/finance-work-027.json), FIN-01–16 et qualifications des 118 couples préservés. Recalcul intégral, écart fictif de 500 en instruction et clôtures suspendues. |
| Vitrine | 14 triplets relus; dix rubriques éditoriales candidates. Visa des textes, preuves et données avant publication. |
| Reprise | [Ordre en six livraisons](REPRISE-CODEX-WORK-027.md), relié à la transmission Work 018–026. Aucun nouvel essai produit. |

Les 166 passages, 237 critères, 32 références, parcours et simulations antérieures sont préservés. #151, #152, #153 et DS003-A restent ouverts.

## Lot institutionnel 028

| Domaine | Preuve et état |
| --- | --- |
| Programmes et financement | Dossier Ramadan prêt pour instruction, trois capacités proposées et quatre dossiers partenaires privés. 6 lignes indicatives sur 81, 75 à chiffrer. Aucun financement engagé ou attesté par le lot. |
| Finance | Sept F27 contre-vérifiés et huit cas limites exécutés. Aucun écart numérique avec F27. KZ 5 000, VC −1 000 et KZC 4 000 explicités. 118 qualifications conservées. |
| Parcours intégral | [Preuves fictives](fixtures/finance-intermodules-work-028.json) : dix domaines, huit remises et six refus ou rejeux contrôlés. La preuve sur le produit reste à recueillir. |
| Mise en service | [Conditions d’activation par module et livraison 6](MISE-EN-SERVICE-WORK-028.md). Les décisions, visas et qualifications externes restent en instruction. |

Les 166 passages, 237 critères, 32 références, onze parcours, recettes et travaux précédents demeurent la base. #151, #152, #153 et DS003-A restent ouverts. Recalcul intégral, réserves et clôtures suspendues préservés.

## Lot institutionnel 029

- Chiffrage candidat : 24 lignes supplémentaires sur 81, soit 30 valorisées à titre indicatif et 51 à chiffrer. Onze relevés issus de sept pages tarifaires, avec portée et exclusions. Ne pas assimiler le sous-total à un besoin complet ni à une ressource acquise.
- Ramadan : postes annexes et contrôles renforcés, neuf montants indicatifs sur 24 lignes complémentaires. Dossier Tabaski approfondi; quatre dossiers candidats conservés. Aucune sollicitation ou dépense.
- [Point unique Work 029](MISE-EN-SERVICE-WORK-028.md#point-unique-de-reprise-work-029) : preuves de concordance des sept cas F27, huit cas limites et traversée F28, six livraisons préservées et dépendances explicites. Pas d’essai produit.
- Recalcul intégral, 118 couples, réserves professionnelles, écart fictif et clôtures inchangés. 166 passages, 237 critères, 32 références, onze parcours et simulations préservés. #151, #152, #153 et DS003-A ouverts.

## Lot institutionnel 030

- Chiffrage : 3 nouvelles lignes indicatives, soit 33/81; 48 encore à chiffrer. Trois compléments d’équipement Ramadan valorisés à titre indicatif. Trois références de prix retenues et deux comparateurs écartés. Prix complets et fonds restent à prouver.
- Ramadan : trois scénarios dimensionnés et coûts d’imprimés contrôlés; besoins, capacités et effectifs candidats. Bordereau de huit lots, comparatif vierge et missions préparés. Aucune activation ni disponibilité déduite.
- [Complément de transmission](MISE-EN-SERVICE-WORK-028.md#complément-opérationnel-work-030) : règles de préparation, contrôle des lots et lancement par seuil. Recettes antérieures, FIN-01–16 et six livraisons préservés. F27/F28 et 118 qualifications non rouvertes. 166 passages, 237 critères, 32 références et onze parcours préservés.

## Lot institutionnel 031

- Index privé : 56 entrées distinctes et versions qualifiées, neuf validations regroupées. Aucun document institutionnel existant recréé.
- Ramadan : capacité déterminée seulement après saisie des preuves. Sept contrôles fictifs des formules exécutés dans un tableur. Budget intact, 33/81 indicatives et 48 lignes encore à chiffrer. Neuf requièrent un devis personnalisé, neuf relèvent d’une décision ou d’un justificatif et trente demandent d’abord un dimensionnement ou une capacité attestée.
- Onze parcours utilisateur préparés pour ordinateur/Android, statut Non exécuté. FR, EN et AR intégrés à la preuve. [Point d’arrêt 031](MISE-EN-SERVICE-WORK-028.md#point-darrêt-institutionnel-work-031) et reprise par six livraisons.
- 166 passages, 237 critères, 32 références et preuves antérieures conservés. Finance et écarts ouverts inchangés.

## Lot stratégique et opérationnel 032

| Périmètre existant | Qualification 032 | Recette et dépendances |
| --- | --- | --- |
| D1, Nour Al-Hidaya et Club Khuddam (MET-04) | Parcours pédagogiques et volontariat documentés. Critères fonctionnels complémentaires pour le suivi, l’inscription assistée et la séparation entre catégorie, mission et habilitation. | N11-01 et C11-01 à exécuter sur candidat attesté. Visa des contenus pédagogiques et validation des attestations selon les organes compétents. |
| Opérations terrain, accessibilité et continuité | Dix profils rapprochés des interfaces en lecture. Contrôles FR/EN/AR, RTL, refus, confirmation et reprise précisés. Cinq simulations documentaires sur données fictives. | O11-01, P12-01 et P12-02 à exécuter sur le produit. |
| Gouvernance, communication et programmes | Dossiers candidats privés pour instruction. Les informations historiques déclaratives gardent leur qualification antérieure. | Aucune évolution du statut d’adoption ni de la couverture produit. |

[Critères d’acceptation 032](MISE-EN-SERVICE-WORK-028.md#complément-opérationnel-work-032). Les 237 critères, 166 passages, 32 références, onze parcours et six livraisons sont conservés. Aucun statut développé, testé ou validé n’est relevé sur la base de ce seul lot. Finance et écarts ouverts demeurent au point d’arrêt 031.

## Lot stratégique et opérationnel 033

| Critères existants | Complément fonctionnel | Qualification |
| --- | --- | --- |
| ADM-08, ADM-09, ADM-11 | Provenance, arrêtés, preuves, échéances et lecture seule du tableau de bord. | S33-01 et S33-05 spécifiés. Éligibilité des sources et recette de la vue à vérifier. |
| MET-01 à MET-04, INT-01 | Indicateurs comparables, décompte distinct, suivi multi-modalités Nour et périmètres opérationnels. | S33-02 à S33-04 spécifiés. Émulateur et essais produit à distinguer des contrôles de calcul. |
| ADM-03, ADM-04 et SEC-01 | Habilitation bornée et réévaluée lors du détail et de l’export. | S33-04 spécifié. Preuve de retrait d’accès à recueillir dans la recette existante. |
| FIN-03, FIN-04, FIN-05 et FIN-08 | Agrégats de pilotage séparés des montants prévisionnels et promesses. Tracer la date et la source. | S33-05 spécifié. Les états comptables et leurs réserves restent au point d’arrêt 031. |

[Transmission 033](MISE-EN-SERVICE-WORK-028.md#complément-stratégique-work-033). Aucun des 237 critères n’est remplacé. Les onze parcours et six livraisons servent de référence. Les contrôles documentaires et les preuves techniques existantes restent qualifiés à leur niveau.

## Lot stratégique et opérationnel 034

| Critères existants | Complément | État |
| --- | --- | --- |
| MET-01, MET-02, INT-01 | Formation assistée, évaluation et critères d’attribution versionnés. | S34-01 et S34-02 spécifiés. |
| MET-02, ADM-03, SEC-01 | Orientation administrative, accès restreint et circuit urgent indépendant de la complétude. | S34-03 spécifié. |
| MET-01, FIN-05, ADM-03 | Équipement unique, réception, maintenance et étude conditionnée par les mesures. | S34-04 spécifié. |
| ADM-09, MET-01, FIN-08, INT-01 | Capacité et rapports par périmètre, réemploi des 14 indicateurs et deux mesures candidates. | S34-05 spécifié. |

[Transmission 034](MISE-EN-SERVICE-WORK-028.md#complément-programmes-work-034). Les quatre contrôles fictifs E34 sont documentaires. Aucun statut de réalisation produit, d’adoption ou de recette n’est relevé. Les 237 critères, les exigences S33 et les parcours existants sont préservés.

## Lot stratégique et opérationnel 035

| Critères existants | Complément | Qualification |
| --- | --- | --- |
| ADM-01, ADM-04, ADM-08, ADM-11 | Demandes interservices, suivi des décisions, échéances et suppléance. | S35-01 spécifié. |
| ADM-05, ADM-06, ADM-07, ADM-10 et INT-02 | Liaisons externes minimales, version de référence et solution de repli. | S35-02 spécifié. Critères d’offre qualifiés selon disponibilité publique. |
| ADM-03, SEC-01, MET-02 | Cycle d’accès et passation, traitement accessible des réclamations et contrôle de diffusion. | S35-03 et S35-04 spécifiés. |
| ADM-09, MET-01, FIN-03, FIN-05, FIN-08, SEC-02 et INT-01 | Rapports à même arrêté, révisions et conditions de pilote. | S35-05 et S35-06 spécifiés. |

[Transmission 035](MISE-EN-SERVICE-WORK-028.md#complément-fonctionnement-et-lancement-work-035). Six contrôles M35 exécutés sur données fictives hors produit. Les 237 critères, les onze parcours et les acquis S33 et S34 sont préservés.

## Lot stratégique et opérationnel 036

| Critères existants | Complément | Qualification |
| --- | --- | --- |
| SEC-02, ADM-09, FIN-08 et INT-02 | Quotas et coûts par périmètre, charge isolée et contrôle du candidat de démonstration. | S36-01, S36-03 et S36-06 spécifiés. |
| ADM-02, ADM-03, FIN-02 et INT-01 | Références GED, empreinte, export, reprise et repli de version indépendant. | S36-02 et S36-07 spécifiés. |
| ADM-05, ADM-06, MET-02 et SEC-01 | Notifications et assistance, rôle actif, déduplication et repli. | S36-04 et S36-05 spécifiés. |

[Transmission 036](MISE-EN-SERVICE-WORK-028.md#complément-pérennité-et-exploitation-work-036). Quatre preuves D36 qualifiées uniquement au niveau documentaire. Les 237 critères, onze parcours, six livraisons et exigences S33–S35 sont préservés.

## Maturité fonctionnelle · lot 037

[237 lignes de preuve](MATURITE-WORK-037.csv). Chaque identifiant conserve son attendu et son parcours. Au périmètre examiné, 22 comportements identifiés dans le code, 34 partiels, 39 documentaires, un essai historique et 141 sans preuve unitaire suffisante. Les 23 compléments S33–S36 et leurs liens aux critères et livraisons sont rapprochés dans le dossier [Audit et reprise 037](REPRISE-ET-RECETTE-WORK-037.md). Aucun reclassement en recette commune, validation présidentielle ou production.

## Lot stratégique et opérationnel 038

Les 141 lignes à preuve insuffisante du lot 037 ont reçu une instruction individuelle. Quatre comportements de code, 30 briques partielles, dix preuves documentaires suffisantes dans leur périmètre, 75 modèles ou procédures partiels et 22 preuves individuelles restant à obtenir. Les colonnes du lot 037 sont conservées. Les classements 038 distinguent preuves techniques et documentaires. [Relevé individuel](MATURITE-WORK-037.csv) · [Transmission et première séance](REPRISE-ET-RECETTE-WORK-037.md#lot-038--décisions-de-reprise-à-partir-des-preuves).

## Lot stratégique et opérationnel 039

Les 22 lignes résiduelles conservent leur instruction 038. Douze contrôles ciblés C11-01 et deux observations complémentaires sur le logo Club et les formats d’export Nour ont été consignés. Les huit autres lignes sont sans preuve nouvelle suffisante. Aucun critère promu en validation ou en production. [Transmission et fiche de séance](REPRISE-ET-RECETTE-WORK-037.md#lot-039--comptes-institutionnels-et-conditions-de-la-première-séance) · [Matrice](MATURITE-WORK-037.csv).

### Lot 040 — mise à jour ciblée des preuves

La colonne « Preuve ciblée 040 » de MATURITE-WORK-037.csv complète huit critères parmi les 237. L1 bénéficie de la consolidation et des artefacts #219–220 ; L3 de l’intégration assistée ; L4 du retour sur émulateur. La transmission 037, section 040, fixe les contre-épreuves et la première séance. Les qualifications de recette physique, d’acceptation et de production demeurent en attente. Les 23 exigences S33–S36 sont conservées sans extension de périmètre.

#221 complète R05-04 et R18-03 avec une preuve sur émulateurs pour les droits personnels et d’équipe après suspension, la concurrence et le périmètre du gestionnaire. La recette du candidat intégrant ce correctif reste à exécuter.

Dernier relevé 040 : #222 (36e9fc3, parent #221) ajoute un canal fictif de remise à destination approuvée, avec identifiant stable, accusé perdu puis rejeu dédupliqué et reçu expurgé. Le test et le service ont été examinés en lecture. CI Firestore 46963073307 en cours au relevé. Pour R05-04 et la séance L1, demander au futur canal autorisé les preuves de remise exclusive, expiration, consommation unique et récupération sans réactivation d’équipe. Aucun lien réel émis. Périmètre final : huit PR (#215–222), dix-sept workflows réussis et un en cours au relevé ; huit critères distincts enrichis.

### Lot 041 · qualification ciblée

Neuf des 237 lignes reçoivent une preuve 041 dans le CSV. Voir la fiche active du lot 041 dans REPRISE-ET-RECETTE-WORK-037.md pour le scénario associé, les limites d’intégration, les sept PR nouvelles et les prérequis PC/A12. Les onze parcours et les six livraisons conservent leurs références.
