# WAT Connect — suivi Work
24 novembre 2026 · Périmètre fonctionnel, documentaire, organisationnel, réglementaire et qualité.

Work audite les PR et leurs preuves, prépare les recettes et documente les résultats exclusivement sur work/*. Codex est responsable du code, des règles Firebase, de l’architecture, des tests automatisés et des builds. Le journal technique WAT_CONNECT_PROGRESS.md relève de Codex. La conception des maquettes relève de la Présidence. Les anciennes maquettes restent archivées. Les PR restent en brouillon et les changements de production ou de gouvernance suivent l’autorisation de la Présidence.

## État examiné avant le lot

| PR | Constats vérifiés | Suite |
|---|---|---|
| #44 / #45 | Même base #42. Les deux touchent activites.html et WAT_CONNECT_PROGRESS.md et protègent les soumissions Activités/Présences et la transition de compte. #44 contient aussi la procédure Agenda et un test de structure; #45 a son propre contrôle exécutable. | Arbitrage Codex sur le code, les preuves à conserver et la filiation. |
| #46 | Annuaire et Club, empilée sur #44. | Confirmer la base si Codex change la filiation Activités. |
| #47 / #48 | #47 empilée sur #44; #48 dépend de #47. iCalendar et préparation des rappels sont des briques de code, sans parcours utilisateur ni envoi livré selon les PR. | Contrôle métier sur données fictives et recette ultérieure sur parcours intégré. |
| #36 / #41 | Inventaire, modèles et matrice de consolidation déjà ouverts sur des branches Work. | Réutiliser ces documents; ajouter des preuves de recette et des exigences manquantes. |

## Fiche de contrôle fonctionnel Activités, Présences et Agenda

| Cas | Préparation fictive | Résultat à relever |
|---|---|---|
| Écriture en cours | Créer une activité puis solliciter un deuxième envoi pendant le premier | Une seule activité. Répéter avec une présence. |
| Changement de compte | Ouvrir un formulaire avec A, puis changer pour B pendant l’opération | Les champs de A disparaissent. Les commandes de B reflètent ses droits. Une confirmation tardive de A ne vide pas le formulaire de B. |
| Export après report | Utiliser la même réunion fictive, reporter l’heure et relire l’invitation | Même identifiant, révision supérieure, heure correcte et absence de données privées dans le fichier. Consigner le comportement du calendrier importateur. |
| Consentement après programmation | Retirer le consentement ou l’accès, puis simuler la date du rappel | Aucune remise au profil devenu inéligible. Le résultat distingue décision du serveur et remise sur appareil. |

Fiche de résultat par cas : [PR / SHA] · [environnement] · [rôle] · [action] · [nombre d’enregistrements] · [preuve anonymisée] · [résultat / ticket]. Aucun de ces scénarios sur appareil ou Firebase distant n’est déclaré réussi sur la seule base d’un test automatisé.

## Reprise
Vérifier les PR ouvertes avant chaque lot. Après l’arbitrage Codex, reporter la filiation et les preuves de CI. En parallèle, préparer la recette Présidence–Secrétariat à partir des modèles #36 et #41, avec un dossier fictif traversant convocation, décision, version du PV et preuve de clôture. Pour une recette avec comptes Firebase staging, utiliser des profils fictifs autorisés.

## Lots documentaires livrés

- PR #50, branche work/suivi-qualite-wat. Arbitrage demandé à Codex dans la [discussion de #45](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/45#issuecomment-7119243219).
- Dossier fictif Présidence–Secrétariat dans docs/RECETTE-PRESIDENCE-SECRETARIAT.md (commit a2a3c35). Les contrôles d’application restent à exécuter.
- PR #49 repérée lors du second inventaire. Vérifier avec Codex les preuves de réservation d’un rappel avant de préparer la recette complète, en réutilisant la fiche Agenda.

## Reprise immédiate — Agenda et Nour

- Recette des reçus Agenda dans docs/RECETTE-AGENDA-RECONCILIATION.md (9860a2b). CI Firestore confirmée sur #49, #51, #52 et #53. Transport réel et affichage sur appareil restent à qualifier.
- Recette de l’admission Nour dans docs/RECETTE-NOUR-ADMISSION-ET-PERIMETRES.md (fb3178c). CI API confirmée sur #54 et #55. Le parcours raccordé et des profils fictifs habilités restent nécessaires.
- Prochaine reprise : relire les PR ouvertes et vérifier les éléments nouveaux sur les périmètres et la preuve d’admission. Compléter la recette transverse avec les modèles #36/#41. Aucun changement d’architecture ou de règles par Work.

## Contrôles suivants — reprise continue

- Nour #56 (c3aa7ed), CI API 45316554636 réussie. Quatre cas NH-07 à NH-10 ajoutés au dossier d’admission (3f26707). L’écriture atomique de la demande et de son reçu reste à raccorder par Codex.
- Dossier Finance chiffré dans docs/RECETTE-FINANCE-CONTROLE-BAILLEURS.md (18e95ce). Résultats calculés sur données fictives, recette staging non exécutée. La dépendance du lot 8 et la validation institutionnelle restent applicables.
- Reprise : relire les PR ouvertes. Examiner les résultats nouvellement disponibles, puis préparer les circuits de recette Projets et Club à partir des modèles existants. Mode objectif autonome sans exécution planifiée : aucun contrôle d’activation exposé à cette session.

## Reprise horaire — 24 novembre 2026

- Tâche existante de coordination mise à jour, fréquence horaire (fuseau Africa/Porto-Novo). Consigne de vérifier l’absence d’autre exécution Work active et de reprendre depuis ce journal. Aucune nouvelle tâche. La vérification de SHA refuse l’écrasement concurrent du journal; elle ne garantit pas un verrou global.
- Projet et Club lot 8 : docs/RECETTE-PROJETS-CLUB-LOT8.md (67acae3), six cas prêts sur un assemblage staging à identifier après arbitrage #44/#45.
- Nour : complément au dossier d’admission (3d36b8f), contrôles #61–62 pour le rejeu et les périmètres, et cas de reprise locale distinct sur #63. Résultats d’application et comptes staging fictifs restent à obtenir.
- Reprendre en vérifiant les nouvelles PR, le suivi #44/#45 et l’éligibilité du SHA de recette. Continuer les contrôles indépendants si la qualification staging est bloquée.

## Référentiel institutionnel — 24 novembre 2026

- Spécifications neutralisées GED, Finance, Achats et Contrats dans docs/EXIGENCES-GED-FINANCE-ACHATS.md (1063f08). Points de départ applicatifs contrôlés : #12 et #69–71 pour Finance; réutilisation des registres #72–75 et de l’Agenda #76–82.
- Les originaux, l’inventaire nominatif et l’audit détaillé relèvent de l’espace privé. Aucune pièce administrative ou financière n’est rattachée à la PR.
- Reprise Work : vérifier les nouvelles PR et les versions attestées. Qualifier la recette GED et QR sur documents fictifs; compléter le rapprochement comptable côté privé lorsque journaux, conventions et pièces sont disponibles. L’activation des paramètres officiels dépend de la validation du régime, des mandats et des seuils. Continuer les contrôles indépendants si ces éléments sont en attente.

- Six scénarios de recette GED et authenticité sur documents fictifs préparés dans docs/RECETTE-GED-ET-AUTHENTICITE.md (1f0a82f). À exécuter sur staging.

## Référentiel institutionnel v0.2 — 24 novembre 2026

- Onze documents autonomes, six modèles Word et cinq annexes de travail préparés dans l’espace privé. Contrôle d’export PDF réussi pour les 22 documents.
- Spécifications neutralisées pour les six circuits documentaires dans docs/SPECIFICATIONS-PROCEDURES-ET-MODELES-WAT.md (5723f48). Le caractère répétable de l’émission, l’accès au document via le QR et la séparation des axes financiers sont spécifiés pour la recette.
- Reprise : poursuivre la revue du référentiel comptable compte par compte, relever la page et les conditions d’emploi, rapprocher les imputations du catalogue applicatif et confirmer les pouvoirs dans les statuts et le règlement intérieur en vigueur. Les données réelles nécessaires à la détermination du régime restent à documenter par la Trésorerie. Poursuivre en parallèle les recettes fictives et les procédures administratives indépendantes.

## Contrôle d’exhaustivité — lot du 24 novembre 2026

- PR ouvertes examinées jusqu’à #95. Matrice v0.1 dans docs/MATRICE-EXIGENCES-WAT.md (d5ef5a3), couverture initiale de 35 exigences et quatre dossiers de validation préparatoires.
- Addendum administration, interconnexion et services externes dans docs/ADDENDUM-ADMINISTRATION-WAT.md (3bca4b2). Huit modèles Word distincts préparés en privé, intégrité de l’archive et huit exports PDF vérifiés. Recettes staging à exécuter.
- Contrôles Finance dans docs/CONTROLES-FINANCE-SYCEBNL-WAT.md (fa81dd8). Revue ciblée du fonds affecté et de la classe 9 dans les références OHADA, rapprochement documentaire des PR #12 et #69–71. Revue exhaustive compte par compte et validation métier à poursuivre.
- Reprise : vérifier les PR ouvertes et actualiser la matrice après chaque lot. Éclater les lignes composites, compléter la référence au cahier des charges et rapprocher Finance avec le catalogue applicatif. Qualifier les contrôles sur staging dès disponibilité. Compléter les dossiers de validation et la bibliothèque par série. Directive ajoutée à la tâche horaire existante.

## Directive consolidée — 25 novembre 2026

- PR ouvertes vérifiées jusqu’à #127. #127 porte l’accès du contrôleur habilité au module Finance; preuves techniques décrites dans la PR, recette métier à compléter.
- Registres transitoires et six documents de travail préparés en privé. Points vérifiés : mandat de contrôle, double signature, fixation et échéance de la cotisation, adoption du budget.
- Matrice complétée par quatre exigences neutralisées; aucune pièce originale ni donnée réelle dans la branche. Reprise : rapprochement article par article des versions, SYCEBNL compte par compte et critères de recette pour les contrôles transitoires.

## Reprise v1.1 — 30 novembre 2026

- État initial : branche Work et PR #50; PR ouvertes consultées jusqu’à #156. #154 et #155 doivent être qualifiées séparément selon base et SHA. #156 à rapprocher de l’écart de reprise signalé dans le paquet.
- Le paquet et ses deux archives imbriquées passent les contrôles ZIP. Le dossier v1.1, les quatre pièces v2.0 et les rapports ont été repérés. Le rapport d’audit contient des résultats historiques, y compris un test supplémentaire en échec sur le candidat V2. Work n’a réexécuté ni émulateur ni tests des archives.
- Livrable privé : grille de 46 articles, 85 sous-critères issus des 57 rubriques et six scénarios Finance préparés. Contrôles réalisés : cohérence des identifiants CSV/JSON, unicité des sous-critères et relecture du classeur. Recette staging, appareil physique et persistance restent ouvertes.
- Dépendances : preuves de ressources et de soldes, mandat et décisions d’organe, SHA de recette. Reprise prioritaire : vérifier les comptes et états sur les références OHADA, scinder les sous-critères encore composites et qualifier les preuves Codex. Aucun code ni original publié.

## Lot institutionnel 002 — 30 novembre 2026

- Classeur privé : 237 critères, 46 articles avec disposition, mesure et observations, registre de 46 lignes comptables historiques et contrôles des états SN et SMT. Cinq décisions à instruire : régime et ouverture, cotisations, trésorerie, budget, patrimoine.
- Recette préparée dans docs/RECETTE-WORK-INSTITUTIONNEL-002.md (0d3959f). #151–153 ouverts; #149, #150, #154–156 consultées. DS003-A maintenu ouvert. Contrôles réalisés : couverture des 57 IDs source, unicité et réouverture du classeur. Aucune recette staging exécutée.
- Reprise : vérifier le catalogue Finance sur le SHA cible, compléter le rapprochement compte par compte et cellule par cellule des modèles officiels, comparer les versions statutaires et manuels, qualifier les dossiers de décision et les preuves métier. Aucune donnée ou transcription privée sur GitHub.

## Lot institutionnel 003

- PR #157–162 rapprochées des cas W002. Candidat `c3926308d631b93302da1c2574971d9a19b63365` : GitHub Actions Firestore 46495153216 et Android 46495153290 réussies. Artefacts web et APK listés au même SHA, sans contrôle des octets. Cloudflare staging contrôlé en lecture seule : aucun déploiement de ce candidat attesté. Aucune recette exécutée.
- Classeur privé mis à jour : 237 critères repérés, catalogue Finance, premières lignes d’états SN/SMT et comparaison textuelle des 46 articles avec les deux PDF de formalisation archivés. Les versions de travail et le rapprochement détaillé portail/manuels restent à traiter. Cinq projets de décision préparés en privé.
- #151, #152, #153 et DS003-A restent ouverts pour la recette. #159 suspend les clôtures; aucune fonctionnalité de clôture réglementaire créditée.
- Reprise : attester environnement et fichiers pour le candidat, poursuivre le contrôle par compte et ligne de modèle, documenter les pièces d’ouverture et avancer les lots gouvernance, terrain et opérations.

## Lot institutionnel 004

- PR ouvertes relues jusqu’à #162. Contrôle documentaire effectué sur sept surfaces HTML au SHA candidat. Registre privé des 237 critères mis à jour, avec 59 repères OCR à valider sur neuf pages des modèles OHADA, neuf familles de contrôle Finance et sept catégories de pièces d’ouverture. Classeur réouvert et couverture des 57 rubriques vérifiée.
- Cinq dossiers de décision complétés en privé. Recette neutre intermodules : docs/RECETTE-WORK-INTERMODULES-004.md (669aaac), dix parcours par profil. Recette non exécutée dans l’attente de l’attestation de staging. #151, #152, #153 et DS003-A restent ouverts dans le suivi.
- Reprise : affiner les correspondances exactes du cahier global, vérifier les repères des états sur les fac-similés, compléter la comparaison des versions et manuels, puis exécuter la recette sur SHA attesté. Continuer sur les trois tranches gouvernance, terrain et opérations documentées. Aucun transfert de document confidentiel ni changement de code.

## Lot institutionnel 005

PR ouvertes revues jusqu’à #166. Au SHA #164, CI Cloudflare preview 46498066257, Firestore 46498066202 et Android 46498066280 réussies. Déploiement staging et recette métier non attestés. Spécifications neutres dans docs/SPECIFICATIONS-WORK-LOT-005.md (26878a2). En privé : huit groupes de compétences et 32 lignes vérifiées visuellement sur deux pages SMT, dont des omissions/corrections OCR. Reste : vérification visuelle des autres pages, imputation par compte, sources exactes du cahier global, comparaison complète des manuels et preuves fonctionnelles. Cinq projets restent inchangés et en instruction.

## Lot 005 — complément du 1er décembre

Le cahier global v1.0 et la directive consolidée ont été rapprochés du classeur privé au niveau des 57 rubriques, avec report sur les 237 critères. Le contrôle clause par clause reste à effectuer. Les neuf pages correspondant à l’index des 59 repères OCR ont été consultées visuellement; trois entrées sont des en-têtes ou une note, et les corrections de lecture sont consignées en privé. Les rapprochements d’imputation et la comparaison détaillée des manuels restent ouverts. Voir [le dossier fonctionnel Work](SPECIFICATIONS-WORK-LOT-005.md) pour la clôture, les habilitations et la recette terrain. #151, #152, #153 et DS003-A restent ouverts. Aucun déploiement ni essai distant exécuté par Work.

## Lot institutionnel 006

Contrôles CI du nouveau SHA vérifiés. Deux livrables privés : modèles financiers avec plan de travail et trame pour le professionnel; procédures et fiches opérationnelles. Réouverture des fichiers et calculs fictifs de rapprochement et d’écart budgétaire vérifiés indépendamment des formules Excel. Recette Android et Firebase préparée, non exécutée. Reprise : imputation ligne par ligne du SN/SMT, qualification des comptes, comparaison clause par clause et contrôle complet des manuels. Staging distant non attesté.

## Lot institutionnel 007

[Transmission 007](TRANSMISSION-WORK-007.md) : six rapprochements prioritaires textes/manuels et sept lots fonctionnels ordonnés. En privé : matrice des 237 critères avec six dimensions de preuve et dossier unique d’avis comptable. Modèle Finance recalculé hors staging avec données fictives, résultats vérifiés pour journal, balance, rapprochement et budget. #166 reste le candidat conditionnel; les PR ouvertes consultées n’identifient pas de remplaçant. #151, #152, #153 et DS003-A restent ouverts.

À poursuivre : relier les clauses restantes aux 46 articles et aux manuels après les six écarts documentés, relever les 46 lignes comptables historiques une par une et compléter les lignes SN/SMT avec comptes, pièces et règles. Les exercices et ressources réalisés, inventaire et soldes rapprochés, mandats et PV à jour conditionnent l’avis professionnel et l’adoption. La recette complète des 237 critères requiert des preuves par scénario, dont les essais distants attendent un SHA déployé attesté. Aucune validation déduite de la CI ni modification applicative.

## Lot institutionnel 008

- PR ouvertes examinées jusqu’à #168. #167 au SHA 150de033846379cf176d905069452e5bdd3584bc : Firestore 46547585206 réussie, 61 tests locaux déclarés. #168 : 63 tests locaux déclarés, adaptateur et migration du registre à confirmer.
- Avis fonctionnel dans docs/AVIS-WORK-CLOTURE-008.md (a8eb56c). Six points examinés sur six; quatre nouveaux scénarios prévus, zéro exécuté. Reprise après preuve des transactions, des mandats, du contrôle indépendant, de la rectification et d’un staging attesté. Aucun changement de statut métier.
- Gouvernance : grille antérieure de 46 articles et six écarts documentés. Zéro nouvel article réconcilié en profondeur dans ce lot. Les 46 lignes historiques et l’imputation détaillée SN/SMT restent à terminer; préserver les références vérifiées des lots antérieurs. Inventaire privé et éditions corrigées à reprendre lorsque l’environnement documentaire est accessible. Avis comptable conditionné par les pièces de trésorerie et les mandats, sans hypothèse de solde.
- Les sept fiches existantes restent dans la transmission 007; seule la fiche clôture reçoit un complément. Aucun déploiement, aucune activation.

## Lot institutionnel 009

Accès documentaire rétabli par démarrage de l’environnement. Au lot 008, l’exécuteur était signalé indisponible et renvoyait « No usable execution environment is available ». La cause infrastructure sous-jacente n’est pas exposée. Originaux et livrables contrôlés de nouveau accessibles; aucun renvoi requis. Six copies de manuels complétées en privé, classeur réouvert avec 46 articles, 46 lignes comptables et 237 critères; archive de six fichiers intègre. Dossier professionnel complété, conditions de pièces et d’imputation séparées des propositions. PR ouvertes vérifiées jusqu’à #168 : adaptateur Firestore et migration transactionnelle restent à prouver. Reprise : contrôle clause par clause des articles liés, cartographie compte–ligne SN/SMT et avis professionnel sur pièces. Aucun déploiement ni activation.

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

- 27 nouveaux passages comparés aux textes, aux manuels et aux preuves statiques ou spécifications, soit 64 contrôlés, 102 à traiter. Trois projets v0.6 avec 22 précisions et dossier de validation complété. Original et versions précédentes conservés en privé.
- Cinq nouvelles correspondances confirmées au niveau du modèle SN, dont 552 vers BW / note 13 avec JO p. 369. Présentation SMT du 552 réservée; rapprochement par portefeuille et validation professionnelle avant édition. 13 correspondances vérifiées cumulées.
- PR ouvertes relues jusqu’à #174. Compléments d’approbation consignés dans docs/APPROBATIONS-FINANCE-WORK-014.md. Aucune preuve d’adoption ni recette distante. #151, #152, #153 et DS003-A restent ouverts et clôtures suspendues. Reprendre sur les 102 passages et sur la cartographie SN/SMT.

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

## Lot institutionnel 023 — reprise simulée et formalités

- Départ : PR #50 en brouillon, branche work/suivi-qualite-wat au commit 149c9a82. Aucune PR Codex postérieure à #214 trouvée au relevé.
- [Preuves de reprise et critères pour Codex](RECETTE-REPRISE-WORK-023.md) : dix simulations fictives exécutées, neuf exceptions attendues, sept relectures sans création, retour arrière exact. Écart bancaire fictif de 500 FCFA conservé. Aucun essai sur portail ou staging.
- Dossier privé : douze fiches de formalités, dix fiches 2027, registre candidat de huit traitements, projets de notice et de consentement, annexe aux six dossiers d’instruction et questions de visa comptable. L’inscription associative, la situation fiscale, les formalités APDP et la situation d’employeur sont à confirmer sur pièces selon applicabilité.
- SYCEBNL : deux nouvelles correspondances au niveau des modèles, trente cumulées. Sur 118 couples code ou famille et régime dans le périmètre de travail, 87 restent à examiner ou écarter et 1 relève d’une réserve professionnelle. Réserve 552 SMT, rapprochement séparé des portefeuilles et valorisation des distributions maintenus.
- Suivi : 166 passages, 237 critères, 32 entrées, onze parcours, huit compléments, quatre contrôles hors connexion, quatre fiches R019 et A01–A13 préservés. #151, #152, #153 et DS003-A ouverts. Clôtures suspendues. Documents privés et ff09942 confidentiels.
- Reprise : étendre la cartographie aux rubriques encore sans correspondance justifiée. Qualifier le candidat d’intégration et exécuter les dix cas lorsque les moyens sont autorisés. Préparer les avis comptable et APDP à partir des justificatifs réels déjà disponibles dans l’espace privé.

## Lot institutionnel 024

- Départ : PR #50 en brouillon, commit 623f3084. Dernière PR Codex visible au relevé : #214. Les branches et le code applicatif restent intacts.
- Livrables privés : situation déclarée et preuves à réunir, relance et dossiers de formalités, projets de pouvoirs, registre de reconstitution, procédures bénévolat, qualification des données et addendum aux six dossiers de décision. Aucun dépôt ou compte ouvert.
- Cartographie SYCEBNL sur 118 couples : 31 nouvelles correspondances, 22 usages historiques écartés du mapping direct, 61 correspondances cumulées, 34 couples à examiner, 1 réserve professionnelle pour 552 SMT. Recalcul intégral et écart fictif de 500 FCFA maintenus. Clôtures et états réglementaires définitifs suspendus.
- [Sept règles et critères préparés pour Codex](TRANSITION-INSTITUTIONNELLE-WORK-024.md). Aucun essai produit exécuté. Les dix simulations, neuf exceptions et preuves de retour arrière du lot 023 sont préservées.
- Reprise : examiner les 34 couples restants et qualifier les dossiers présentant plusieurs lignes selon le sous-compte et le sens. Instruire les preuves privées des mandats, de la reconstitution et des flux. #151, #152, #153 et DS003-A ouverts. Le document ff09942 demeure privé.

## Lot institutionnel 025

- Point de départ : PR #50 en brouillon au commit 098e224. Aucune contribution postérieure à #214 relevée.
- Revue privée : cinq transmissions examinées, quatre documents distincts. Registre, addendum aux formalités, relance et six dossiers d’instruction actualisés. Les preuves, montants réels, signatures et identités restent privés. Aucune soumission ni activation.
- 34 couples comptables résiduels examinés. Nouveaux résultats : 10 vérifications, 15 conditionnelles, 6 nouveaux visas professionnels et 3 sans ligne directe. Au total sur 118 : 71 vérifiés, 22 usages historiques écartés, 15 conditionnels, 7 sous réserve et 3 sans ligne directe. Aucune décision sur l’imputation réelle ou le régime de WAT.
- [Huit simulations fictives exécutées et règles consolidées](RECETTE-TRANSITOIRE-WORK-025.md). Chaîne fictive journal, grand livre, balance, rapprochements et états de travail comparée. Rapprochements banque, caisse et remise recalculés; écart fictif de 500 en instruction. Clôtures et états réglementaires définitifs suspendus. Aucun essai portail ou staging exécuté.
- Reprise : poursuivre les visas comptables et la reconstitution sur pièces, confirmer les justificatifs de formalités, exécuter les contrôles du portail sur environnement attesté. Préserver les 166 passages, 237 critères, 32 références, onze parcours, preuves antérieures et confidentialité. #151, #152, #153 et DS003-A ouverts.

## Lot institutionnel 026

- Point de départ : PR #50 en brouillon à 59d6423. Aucune contribution postérieure à #214 trouvée au relevé. Vérifications ciblées des preuves de registre, d’approbation et de projection, des services de recette et du candidat #210. Leur présence effective dans un nouveau staging reste à attester.
- [Finance Work 026](FINANCE-IMPLEMENTATION-WORK-026.md) : 16 capacités, contrat de ventilation et de regroupement, preuves et refus pour 15 conditionnelles. 118 statuts préservés (71 vérifiés, 15 conditionnels, 7 visas, 3 sans ligne directe, 22 écartés du rapprochement direct). Recalcul intégral, écart fictif de 500 en instruction et clôtures suspendues. Régime WAT à instruire.
- Dossier privé : portée et dépendances des actes existants, instruction des frais sur pièces, neuf fiches programmes et 27 lignes de budget candidat, quatorze blocs FR/EN/AR. Aucun financement attesté par cette consolidation. Validation avant dépenses ou diffusion.
- [Transmission consolidée Work 018–026](TRANSMISSION-CODEX-WORK-026.md) : preuves par environnement et critères reliés aux parcours déjà définis. Les contrôles du lot portent sur la documentation et les livrables. Aucun nouvel essai produit distant.
- Reprise : qualifier un candidat commun avec preuve d’ascendance et environnement attesté; instruire les pièces administratives et le visa comptable; compléter le chiffrage et la validation des programmes. #151, #152, #153 et DS003-A ouverts. Les identités, originaux et ff09942 restent privés.

## Lot institutionnel 027

- Point de départ : PR #50 en brouillon au commit 3b552ae; dernière contribution Codex repérée #214. Les audits antérieurs demeurent applicables.
- Six livrables privés : plan annuel 2027 pour neuf programmes avec chronologie Ramadan, budget éditable de 81 lignes (27 par scénario), cadre de financement et quatre modèles, relecture des 14 blocs trilingues et arborescence en dix rubriques, résultats Finance et jeu fictif structuré. Les prix et financements non attestés restent à renseigner.
- [Jeux F27](fixtures/finance-work-027.json) : sept cas calculés en simulation documentaire, dont lettrage, immobilisation, fonds affectés, contributions volontaires, rapprochement par support, stock et états fictifs. Aucun essai portail ni staging. Référentiel FIN-01–16 et 118 qualifications inchangés. Recalcul intégral, écart fictif de 500 en instruction et clôtures suspendues.
- [Transmission 027](REPRISE-CODEX-WORK-027.md) : six livraisons par dépendances, preuves distinguées selon candidat et environnement. Préserver Work 018–026, 166 passages, 237 critères, 32 références et les recettes antérieures.
- Reprise : qualifier un candidat commun et les preuves d’environnement, poursuivre le chiffrage sur devis et pièces existantes. Pièces et visas externes en instruction dans l’espace privé. Aucun acte bancaire redondant ni démarche externe. #151, #152, #153 et DS003-A ouverts; originaux et ff09942 confidentiels.

## Lot institutionnel 028

- Départ : PR #50 en brouillon au commit ffdc5c3. Aucune contribution Codex postérieure à #214 trouvée.
- Dossier privé : Ramadan 2027, quatre dossiers de financement, classeur de chiffrage et contre-recette. Les éléments historiques déclarés ne sont pas requalifiés comme coûts attestés. Six lignes indicatives sur 81 valorisées sur des sources publiques et des volumes candidats; 75 lignes à chiffrer. Aucun engagement d’achat ni contact.
- [Preuves fictives](fixtures/finance-intermodules-work-028.json) : 7 F27 contre-vérifiés, 8 cas limites, 1 traversée de 10 domaines et 6 refus/rejeux. F27-07 clarifié : solde SMT KZ 5 000, variation des dettes +1 000, impact −1 000, résultat ajusté et résultat SN 4 000. Aucun écart avec les valeurs attendues. Maintenir écart fictif de 500, réserves, qualifications des 118 couples et suspension des clôtures.
- [Entrée en service et livraison 6](MISE-EN-SERVICE-WORK-028.md) : preuves, autorisations et blocages par module. Aucune recette portail/staging exécutée. Reprise lorsque le candidat et son environnement sont attestés.
- Points d’arrêt : prix complets et financement à justifier; formalités, preuves de reconstitution et visas externes à obtenir; conditions d’activation à qualifier. Préserver les 166 passages, 237 critères, 32 références et onze parcours, le dossier 018–027 et les originaux privés dont ff09942. #151, #152, #153 et DS003-A ouverts.

## Lot institutionnel 029

- Départ : PR #50 en brouillon au commit 290e1dd. Aucune PR postérieure à #214 trouvée au relevé.
- Dossier privé : trois livrables actualisés, 24 nouvelles valorisations indicatives (30/81, 51 à chiffrer), 11 références réparties sur 7 pages tarifaires. Prix et appartenance aux scénarios qualifiés, devis et financement sur pièces encore nécessaires. Les 9 montants de compléments Ramadan sont traités séparément. Aucun partenaire ou fournisseur sollicité.
- [Contrôle final et point unique de reprise](MISE-EN-SERVICE-WORK-028.md#point-unique-de-reprise-work-029) : 7 F27, 8 cas limites et F28 cohérents, zéro écart numérique. SMT KZ 5 000 et KZC 4 000; réserve KA/KB. Recalcul intégral, classifications 118 et écart fictif 500 inchangés; clôtures suspendues. Livraisons 1–6 maintenues; recette produit à exécuter après preuve d’environnement.
- Suites : chiffrer les postes selon leurs dépendances; ouvrir les décisions de programme seulement avec preuves de disponibilité; documenter formalités et visas externes sans redemander les pièces de dépôt et de mandats déjà disponibles. Le travail documentaire ne constitue ni mise en service ni adoption. Le dossier fonctionnel demeure prêt à reprendre dès accès Codex. 166 passages, 237 critères, 32 références, onze parcours, originaux privés et ff09942 préservés. #151, #152, #153 et DS003-A ouverts.

## Lot institutionnel 030

- Départ : PR #50 en brouillon au commit 44529eb. Dernière contribution repérée : #214. Aucun chantier technique ouvert ou test produit exécuté.
- Budget : 33/81 lignes valorisées à titre indicatif, 48 à chiffrer. Les trois lignes P25 ajoutées sont des configurations papier; les trois compléments de pesage et d’hygiène Ramadan sont suivis séparément. Tableau privé des 27 couples programme/scénario, exigences de prix rendus et devis personnalisés.
- Ramadan et Khuddam : trois scénarios calculés, vérification des volumes, masses, rotations, durées, équipes, stocks, imprimés et seuils. Huit lots de consultation et comparatif vierge préparés. Disponibilités, quantités nettes et financement restent à établir; aucune nomination, commande ou démarche externe.
- [Transmission 030](MISE-EN-SERVICE-WORK-028.md#complément-opérationnel-work-030) : six livraisons préservées, FIN-01–16, F27/F28 et 118 qualifications conservés. Maintenir recalcul intégral, réserves, écart fictif 500 et suspension des clôtures.
- Reprise seulement avec preuves nouvelles : responsables autorisés valident panier, essais, site, équipe, offres et financement; les pièces administratives et visas attendus restent en instruction, sans redemander celles déjà qualifiées. Codex et recette produit attendent un environnement attesté. 166 passages, 237 critères, 32 références, onze parcours et originaux privés préservés. #151, #152, #153 et DS003-A ouverts.

## Lot institutionnel 031

- Départ : PR #50 en brouillon au commit 2236597. Aucune PR postérieure à #214 relevée.
- Index privé de 56 références vérifiées, neuf validations regroupées sans redemander les pièces déjà fournies. Les versions de travail, textes adoptés, visas et pièces officielles sont identifiés.
- Fiche Ramadan et budget : 33/81 lignes indicatives conservées, 48 classées. Sept cas fictifs de calcul passés : données absentes, cible couverte, capacité partielle, fonds fixes insuffisants, coût variable couvert en nature, équipe insuffisante et preuve manquante. Aucun chiffre terrain confirmé.
- Onze parcours préparés sur Web et Android avec prérequis, FR/EN/AR et preuves. Aucune recette utilisateur exécutée. [Point d’arrêt consolidé](MISE-EN-SERVICE-WORK-028.md#point-darrêt-institutionnel-work-031) : reprendre sur pièce, décision, visa, mesure terrain ou candidat attesté. Aucun dossier redondant à lancer.
- Les 166 passages, 237 critères, 32 références, six livraisons, FIN-01–16, 118 qualifications et preuves F27/F28 sont préservés. Maintenir recalcul intégral, écart fictif 500 en instruction, réserves et clôtures suspendues. #151, #152, #153 et DS003-A ouverts. Originaux et ff09942 privés.

## Lot stratégique et opérationnel 032

- Départ confirmé sur la PR #50 en brouillon au commit a6ca2dd. Dernière PR Codex visible au contrôle : #214.
- Quatre livrables privés vérifiés à l’ouverture : référentiels candidats Nour et Khuddam, registre de prospection à 14 entrées, stratégie avec 12 fenêtres éditoriales candidates pour 2027 et volets santé/social, patrimoine et historique, guide opérationnel d’ergonomie et de continuité.
- Dix profils rapprochés d’écrans ou de parcours existants en lecture. Six modules de formation pratique. Cinq exercices documentaires fictifs exécutés (C32-01 à C32-05) avec cinq résultats attendus retrouvés. Aucun essai produit sur Web ou Android et aucune recette distante exécutée.
- [Transmission fonctionnelle 032](MISE-EN-SERVICE-WORK-028.md#complément-opérationnel-work-032) et matrice actualisées. Les 56 références privées, neuf validations, 166 passages, 237 critères, 32 références de base, onze parcours et six livraisons restent les références de reprise. Le traitement historique du point d’arrêt 031 et les preuves administratives déjà reçues sont préservés.
- FIN-01 à FIN-16, 118 qualifications et preuves F27/F28 conservés. Recalcul intégral, écart bancaire fictif de 500 FCFA en instruction, réserves professionnelles et suspension des clôtures. #151, #152, #153 et DS003-A demeurent ouverts. Les originaux et ff09942 restent privés.
- Reprise sur preuve ou objectif opérationnel : visa pédagogique, qualification de l’action sanitaire avec les intervenants compétents, études du centre, ou candidat Web/Android attesté. La transmission est disponible dans le dépôt. La priorité technique revient à Codex dès rétablissement de GEMINI-GROUP.

## Lot stratégique et opérationnel 033

- Départ : PR #50 en brouillon, b34c7ea. La consultation GitHub n’a révélé aucune PR postérieure à #214. Références consultées : statuts et règlement intérieur privés, plan d’action 2027, point d’arrêt 031, lot 032 et plan des six livraisons.
- Quatre livrables privés éditables : plan stratégique 2027–2030 et trois scénarios de mobilisation durable avec modèle territorial, référentiel de 14 indicateurs et maquette candidate Présidence, sept modèles pédagogiques Nour, registre de dix risques avec alertes et escalade. Les quatorze pistes de prospection sont préservées.
- Quatre contrôles documentaires fictifs M33-01 à M33-04 réussis. Aucune recette Web, Android ou staging exécutée. Les cinq exercices C32 sont conservés et n’ont pas été rejoués.
- Cinq exigences [S33-01 à S33-05](MISE-EN-SERVICE-WORK-028.md#complément-stratégique-work-033) rattachées à la matrice et aux six livraisons. La recette dépend du candidat attesté et des droits. Le plan, le contenu pédagogique, les modèles territoriaux et toute option waqf restent à instruire aux niveaux compétents.
- Point d’arrêt 031 et statut déclaratif de l’historique antérieur au 4 septembre 2026 conservés. Les 56 références privées, neuf validations humaines, 166 passages, 237 critères, 32 références de base, onze parcours et six livraisons sont préservés.
- FIN-01 à FIN-16, 118 qualifications et F27/F28 conservés. Recalcul intégral, réserves professionnelles, écart fictif de 500 FCFA en instruction et clôtures suspendues. #151, #152, #153 et DS003-A demeurent ouverts. Originaux et ff09942 privés. Priorité technique rendue à Codex quand GEMINI-GROUP sera rétabli.

## Lot stratégique et opérationnel 034

- Départ confirmé sur la PR #50 en brouillon au commit 2f27a90. Aucune PR postérieure à #214 repérée. Sources de reprise : plan et modèles 027, dossiers et prospection 032, plan et suivi 033, point d’arrêt 031.
- Quatre fichiers privés éditables couvrent cinq dossiers candidats : jeunes filles, accompagnement scolaire, santé communautaire, énergie des mosquées, Centre WAT et Digital Hub. Les 14 indicateurs et 14 pistes existants sont réutilisés. Deux mesures spécifiques sont proposées. Cinq argumentaires et annexes de financement restent candidats.
- E34-01 à E34-04 réussis en simulation documentaire : attribution scolaire, orientation, équipement et capacité. Aucun essai Web, Android ou staging exécuté. [S34-01 à S34-05](MISE-EN-SERVICE-WORK-028.md#complément-programmes-work-034) rattachés à la matrice et aux livraisons existantes.
- Dépendances : protection et contenus de formation à viser, critères scolaires à instruire, circuit et conventions sanitaires à qualifier, relevés techniques et foncier à documenter, prix et ressources à confirmer, candidat de recette attesté. Point d’arrêt 031 et acquis 033 conservés. Historique antérieur au 4 septembre 2026 déclaratif.
- Préserver 56 références privées, neuf validations humaines, 166 passages, 237 critères, 32 références de base, onze parcours et six livraisons. FIN-01 à FIN-16, 118 qualifications, F27/F28, recalcul intégral, réserves, écart fictif de 500 FCFA en instruction et clôtures suspendues. #151, #152, #153 et DS003-A ouverts. Originaux et ff09942 privés. Priorité technique à Codex au rétablissement de GEMINI-GROUP.

## Lot stratégique et opérationnel 035

- Départ confirmé au commit cacc387 sur la PR #50 en brouillon. Aucune PR postérieure à #214 relevée. Reprise des manuels candidats, des prises de fonction 021, de la recette 031, des formations 032 et des travaux 033–034.
- Cinq livrables privés éditables couvrent le cadre quotidien et les accès, 12 familles de services comparées sur sources officielles accessibles, les circuits de protection et les jalons de lancement, neuf trames de rapports et une note hebdomadaire, puis un mois fictif à neuf événements.
- M35-01 à M35-06 exécutés et réussis dans un modèle documentaire. Six exigences [S35-01 à S35-06](MISE-EN-SERVICE-WORK-028.md#complément-fonctionnement-et-lancement-work-035) reliées aux critères, parcours et livraisons existants. Aucune recette Web, Android ou staging.
- Dépendances : candidat Web/Android attesté, instruction des accès et voies de protection, éligibilité et autorisations des services externes, conditions de sortie et de facturation. Aucun service ni habilitation activé. Point d’arrêt 031 et acquis S33/S34 préservés.
- Préserver 56 références privées, neuf validations humaines, 166 passages, 237 critères, 32 références de base, onze parcours et six livraisons. Historique antérieur au 4 septembre 2026 déclaratif. FIN-01 à FIN-16, 118 qualifications, F27/F28, recalcul intégral, réserves, écart fictif de 500 FCFA en instruction et clôtures suspendues. #151, #152, #153 et DS003-A ouverts. Originaux et ff09942 privés. Priorité technique à Codex au rétablissement de GEMINI-GROUP.

## Lot stratégique et opérationnel 036

- Départ confirmé au commit 8e48573 sur la PR #50 en brouillon. Aucune PR postérieure à #214 relevée. Reprise de la recette 031 et des travaux de continuité, de lancement et d’écosystème 032 et 035.
- Quatre fichiers privés : classeur à trois hypothèses et 19 références officielles réparties dans le dossier, comparaison des cinq options GED et quatre scénarios de charge, notifications et assistance, démonstration en neuf stations et cadre de réversibilité. Sept postes restent à chiffrer dans l’hypothèse élargie.
- Quatre simulations D36 exécutées : intégrité et restauration locale fictive, refus de cible non admissible, déduplication d’envoi avec rôle réévalué, distinction repli applicatif et données. Contrôles du classeur exécutés. Aucun essai de charge ni recette Web, Android ou staging.
- [S36-01 à S36-07](MISE-EN-SERVICE-WORK-028.md#complément-pérennité-et-exploitation-work-036) rattachés à la matrice, aux parcours et aux livraisons existants. Dépendances : candidat attesté, volumes observés, tarifs régionaux et routes réelles, qualification de la GED et de la récupération. Aucune activation de facturation ni connexion de service.
- Point d’arrêt 031, acquis S33 à S35, 56 références privées, neuf validations humaines, 166 passages, 237 critères, onze parcours et six livraisons préservés. Historique antérieur au 4 septembre 2026 déclaratif. FIN-01 à FIN-16, 118 qualifications et F27/F28 préservés. Recalcul intégral, réserves, écart fictif de 500 FCFA en instruction et clôtures suspendues. #151, #152, #153 et DS003-A ouverts. Originaux et ff09942 privés. Priorité technique à Codex au rétablissement de GEMINI-GROUP.

## Lot stratégique et opérationnel 037 — 2 décembre 2026

Point de départ 63c24c0, PR #50 en brouillon. [Audit et reprise 037](REPRISE-ET-RECETTE-WORK-037.md) et [237 lignes de preuve](MATURITE-WORK-037.csv). Contrôle de 237 identifiants distincts, 57 rubriques, onze parcours, 23 compléments et six livraisons. Sur les 57 lignes avec une pièce Git examinée, 32 renvoient à un fichier identique au socle #210 et 25 à un apport de branche. Les quatre têtes #211–214 ont le même parent. Dernière PR relevée : #214. Suites Node existantes sur trois têtes : 360 réussites, zéro échec, huit TODO. Aucune recette Web/Android du candidat commun. Politique de conservation candidate et analyse des sept inconnues du budget élargi documentées. #151, #152, #153 et DS003-A ouverts, recalcul intégral et suspension des clôtures maintenus. La reprise technique dépend de l’état local préservé, des deux builds au même SHA et de l’attestation de staging.

## Lot stratégique et opérationnel 038

Base ea3d442. Dernière PR relevée : #214. Les 141 lignes ont été examinées, dont 102 dans les cinq parcours prioritaires. 119 lignes ont reçu une qualification probante bornée, 22 restent sans preuve unitaire nouvelle. Deux libellés du complément 032 rectifiés selon 011–012. Huit TODO de la même suite identifiés et instruits. Six suites existantes exécutées sur #211 et #21 : 155 réussites, zéro échec, huit TODO. Provisionnement #21 identifié hors tête #211. La séance PC/A12 attend le candidat commun, les deux paquets et le staging attesté. #151, #152, #153 et DS003-A restent ouverts. Clôtures suspendues. [Relevé individuel](MATURITE-WORK-037.csv) · [Transmission et première séance](REPRISE-ET-RECETTE-WORK-037.md#lot-038--décisions-de-reprise-à-partir-des-preuves).

## Lot stratégique et opérationnel 039

Base 1347d75. Comparaison de 18 chemins aux six révisions #21 et #210–214 ; cinq contributions historiques supplémentaires rapprochées par contenu. Huit écarts de contrat ou d’intégration documentés, trois options serveur, cinq travaux pour L1. Sept suites existantes : 178 réussites, zéro échec, huit TODO ouverts ; huit scénarios préparés. Deux icônes identiques aux sources privées ; quatre rendus documentaires, aucun essai Android ou staging. Dernière PR relevée : #214. #151, #152, #153 et DS003-A ouverts ; recalcul intégral, réserves, écart fictif et suspension des clôtures maintenus. [Transmission et fiche de séance](REPRISE-ET-RECETTE-WORK-037.md#lot-039--comptes-institutionnels-et-conditions-de-la-première-séance) · [Matrice](MATURITE-WORK-037.csv).

## Lot 040 — comptes d’équipe, cache et retour de stock

Point de départ documentaire 0fe0cce. Six PR contrôlées (#215–220), seize workflows réussis et six références d’archives de #219–220 examinées. Candidat #220 au SHA 20ba6f4707c60aa33548e17d91c8bda5d135a799. Cinq suites rejouées localement : 162 réussites, zéro échec et sept TODO. Une des huit limites historiques du cache possède désormais un test automatisé ; la contre-recette sur appareil reste ouverte. Huit critères reçoivent une preuve ciblée. La fiche PC/A12 active et les contre-épreuves comptes, cache et F27-06 figurent dans REPRISE-ET-RECETTE-WORK-037.md, section 040. Étude exploratoire distincte à usage privé.

Reprise Codex : vérifier le dernier SHA réel, qualifier le canal confidentiel, App Check et le périmètre des identités à double usage. Work attend l’attestation Web/Android et du service avant recette. Aucun essai distant ou physique exécuté. #151, #152, #153 et DS003-A restent ouverts ; écart fictif de 500 FCFA en instruction, recalcul intégral et suspension des clôtures maintenus.

Actualisation en cours de lot : #221, ouverte après le premier relevé, examinée au SHA 5336b73. CI Firestore 46962540911 réussie. Total final : sept PR et dix-sept workflows réussis. Sur émulateur, le retrait porte désormais sur l’accès équipe, avec lecture personnelle préservée. La concurrence et la conservation des droits hors périmètre disposent de preuves nouvelles. Huit critères distincts complétés sur l’ensemble du lot ; les deux lignes comptes sont enrichies une seconde fois.

Dernier relevé 040 : #222 (36e9fc3, parent #221) ajoute un canal fictif de remise à destination approuvée, avec identifiant stable, accusé perdu puis rejeu dédupliqué et reçu expurgé. Le test et le service ont été examinés en lecture. CI Firestore 46963073307 en cours au relevé. Pour R05-04 et la séance L1, demander au futur canal autorisé les preuves de remise exclusive, expiration, consommation unique et récupération sans réactivation d’équipe. Aucun lien réel émis. Périmètre final : huit PR (#215–222), dix-sept workflows réussis et un en cours au relevé ; huit critères distincts enrichis.

## Lot 041 · reprise depuis ffbd03a · 3 décembre 2026

PR #223–229 examinées en lecture. Seize workflows réussis sur ces sept PR, plus confirmation de la CI #222. Onze fichiers comparés avec les sources de #227 ; trois archives de ce SHA identifiées. Trois suites locales sur #227 : 148 réussites, zéro échec, six TODO. Neuf critères complétés. Reprise prioritaire : intégrer ou qualifier ensemble #228 et #229, vérifier depuis GEMINI-GROUP le staging effectivement servi, puis attester App Check et le canal de remise avant la séance PC/A12. Les authentifications ont été confirmées par la Présidence. La préparation IA est consignée séparément en privé. #151, #152, #153 et DS003-A restent ouverts. Écart fictif de 500 FCFA en instruction et clôtures suspendues.

## Lot 042 · Work 2 · 15 décembre 2026 · suite du lot 041

La PR #292 (work/espace-presidence-v25) et son fichier docs/REPRISE-WORK-V22.md portent la reprise actuelle. La correction de la Présidence sur Samsung A12 prévaut sur les recettes techniques. Référence interne figée V2.5, Welfare V22, aucun remplacement de logos ou de maquette. Aucun accès réel, changement de règle, de facturation ou de production autorisé par ce lot.

- Recette active sur wat-connect-staging : seul bd441eb4bba702bfafd300d8c10e2544fc517bf5 a été autorisé. Cloudflare a6896ad9-f198-42dc-be88-243dd45e352c, 100 %, 42/42 fichiers. Retour possible à 591530c8-26d2-4bb9-9f93-3699462db641. Accueil relu après les corrections GitHub. La Présidence a refusé la conformité de cette première intégration.
- Candidat NON déployé : 9d2f33e6a5986762b2804d22db3852b5f9d99dc7, suite de 9bc8770. Comparaison 15 responsabilités, connexion et accueil à 360 et 1366 px. Les 189 contrôles sur réponses fictives ont été reproduits sur le paquet GitHub. 54/54 parcours de navigation. APK de débogage du run 49471849022, essai640r1, SHA-256 6f9b444b9f1ed5e90c73335bd733f42eef1fd932f361e51007e37def4e65da7d. Les 44 fichiers Web concordent octet par octet avec l’APK. Ne pas confondre avec le canal pilote #291 épinglé à #290.
- Le sélecteur, les onglets et les cartes sont dans index.html et lib/espace.js. Les routes et les droits serveur restent distincts. Ne pas déduire un mandat d’un identifiant d’affichage. Un brouillon local par utilisateur, projet et rôle sur enregistrement explicite, sans GED. Garder les comptes de test fictifs. Les échéances et alertes affichées ne couvrent que les projets.
- Reprise : vérifier d’abord les reprises horaires, le SHA de #292 et le trafic Cloudflare. Raccorder les services de décision, validation et archivage sous contrôle des habilitations. Les écrans secondaires (finance, projets, programmes, activités, membres, Club, Nour et espace institutionnel) gardent leurs styles historiques. Vérifier aussi les parcours hors ligne, App Check, signature et appareils. Maintenir les réserves #151–153 et DS003-A, les six TODO et les clôtures suspendues. Aucun déploiement supplémentaire sans décision explicite.
- WAFIKRA séparé : archive Navigateur-Continuité vérifiée, 361 empreintes. Banc corrigé pour attendre les deux messages avant fermeture. Six contrôles locaux validés sur trois profils Chromium, zéro appel IA distant. La récupération réelle et la persistance multi-appareils physiques restent non attestées.
- Les cinq workflows GitHub du candidat sont passés après reprise de la CI Firestore interrompue au téléchargement Playwright. Sur émulateurs Auth et Firestore, le scénario de pilotage couvre connexion, création de projet, jalon 12/30, relecture, export et activité liée. Aucune validation métier de la Présidence ne se déduit de ce résultat.

## Lot 043 · 15 décembre 2026 · reprise après 6ac3b4f0

PR #292 en brouillon, branche work/espace-presidence-v25. Suite de 9d2f33e : 3eb9ede (alertes, échéances et transfert de brouillon), 50aee04 (GED de recette), ef98af57669ca108fc97722bd2f9dd2f770b9e0c (navigation et contrôle Android). Lire également docs/REPRISE-WORK-V22.md sur la branche technique.

- Relecture des reprises horaires, PR #290–292 et #50. Worker de recette toujours a6896ad9-f198-42dc-be88-243dd45e352c à 100 %, bd441eb4 non validé. Les GET sans jeton sur /api/institutional/workspace, /api/institutional/draft et /api/staff/recipe/app-check donnent 404. Aucun déploiement ni changement de droits. Maintenir la suspension de validation.
- Les cinq workflows ef98af57 sont réussis. Sur le paquet Web GitHub, scripts/recette-espaces.py, recette-modules.py et recette-ged.py rejoués avec services interceptés. 189 configurations, 48 contrôles secondaires, transfert manuel chiffré, conflit de révision et retrait d’accès. Le test Firestore du brouillon utilise une attestation simulée et une vraie transaction sur émulateur. Aucune preuve App Check distante ou sur A12. La validation et la signature documentaire restent distinctes de la consultation des statuts et de la sauvegarde des brouillons.
- Paquets Web Android et Cloudflare identiques. APK de test essai643r1, SHA256 a5c49db7f1e8f003b08b1ec9813786f222196b4e2bb95ac2f63169966b1b2aea, 44 fichiers concordants. Le canal stable #291 reste non signé et épinglé à #290. Ne pas promouvoir le binaire de débogage.
- Nour : recette serveur Agenda et Nour réussie. WAFIKRA isolé : 17 tests continuité, 18 missions, 5 documents portables et 4 scénarios locaux de navigation réussis sur données fictives. Aucun appel IA externe.
- Prochaine reprise : revoir les mandats institutionnels et raccordements d’identité réels avant toute activation, traiter les écrans de détail et traductions restantes, qualifier l’attestation sur les plateformes autorisées et la mise à jour Android signée hors CI. Maintenir les six TODO et les réserves financières du lot 042. Aucune fusion, production, facturation ou modification du compte fondateur.
