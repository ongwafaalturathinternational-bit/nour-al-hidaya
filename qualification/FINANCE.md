# WAT Connect · Registre cumulatif de l’autonomie comptable

Point initial V95, décision de reprise d89192a. Ce document reste le registre commun des huit composantes. Pour chaque livraison, compléter la ligne concernée et ajouter au journal la preuve de réception, le périmètre et les réserves. Maintenir les versions antérieures dans [REPRISE](REPRISE.md). Les numéros d’exigence E01 à E14 suivent la directive de la Présidence. Les travaux indépendants avancent sans attendre un changement de régime.

## Ordre des lots et conditions de passage

| Rang et composante | Déjà livré ou prouvé | Raccordement ou développement restant | Condition de réception |
|---|---|---|---|
| 1 · WAT Contrôle | V93 à V95, rapprochements, justificatifs et transferts. [Historique](historique/decisions.csv) | Raccorder les preuves encore ouvertes par fonction. Conserver les gardes des émulateurs. | Commit, test ciblé, empreinte et réception Web distincts des validations métier |
| 2 · WAT Comptabilité · E01 E11 E12 | Exigences Work 014–015, sans plan activé | Importer la nomenclature officielle SYCEBNL versionnée avec source, page, date d’effet, hiérarchie et comptes autorisés. Paramétrer SMT et SN par exercice. | Texte officiel et annexe vérifiés, ressources réalisées, exemptions, choix documenté et visa. Aucun régime par défaut |
| 3 · WAT Trésorerie et WAT Comptabilité · E02 | Comptes, ouvertures, opérations, transferts et soldes datés | Construire les pièces équilibrées débit/crédit, validations distinctes, contrepassations, avances, remboursements et prévisions | Plan approuvé, équilibre par pièce, conservation des originaux, tests de concurrence et de reprise |
| 4 · WAT Comptabilité · E02 E03 | Statuts et références du registre disponibles | Relier chaque opération validée à un seul événement comptable. Reprendre le même reçu si la réponse est perdue. | Transaction atomique, clé stable par source, révision et nature. Rejouer sans doublon. Aucun compte déduit d’un simple libellé |
| 5 · WAT Comptabilité · E03 E04 E05 E09 | Journal de gestion et détail daté V94 | Produire les journaux comptables, le grand livre et la balance depuis les mêmes lignes validées. Remonter de chaque solde à la pièce. | Concordance des totaux débit/crédit et des soldes, reports vérifiables. Le relevé de trésorerie ne vaut pas grand livre |
| 6 · WAT Budget et WAT Finance Projets | Budgets de travail, dépenses par affectation, suivi des dons et projets | Raccorder versions adoptées, engagements, plafonds, révisions, bailleurs et fonds affectés. Relier conventions aux projets et décisions habilitées. | PV et mandats applicables, contrôle indépendant des dépassements, distinction nature et trésorerie |
| 7 · WAT Stock et WAT Finance Projets · E13 | V83–V88, rapprochement documentaire des campagnes et distributions | Fournisseurs, achats, réceptions, inventaires, retours, immobilisations, amortissements et affectations | Conservation des quantités et valeurs par projet. Ramadan et Tabaski restent suspendus pour les transactions réelles |
| 8 · WAT Trésorerie et WAT Contrôle · E06 E10 | Rapprochements datés, validation distincte et comparaison du relevé | Import de relevés, lettrage manuel, suggestions assistées, annulation traçable, échéanciers clients et fournisseurs | Aucun rapprochement ambigu automatique. Écarts justifiés et validés séparément |
| 9 · WAT Facturation · E08 E14 | V87–V95, copies chiffrées, empreintes et références documentaires | Dossier GED lié à chaque pièce, factures, avoirs, reçus et interface e-MECeF de recette | Spécification DGI Bénin à jour, homologation et mandat requis. Aucun numéro ou envoi officiel |
| 10 · WAT États financiers · E07 | Comparaison des archives V93. Moteur de clôture sur émulateur uniquement | Régularisations, provisions, états applicables par régime, bilan, résultat, flux et notes selon textes validés | Rapprochement journal, grand livre, balance et états. Clôtures réelles interdites sans décision distincte |
| 11 · WAT États financiers et WAT Contrôle | Pièces unitaires et exports de gestion | Assembler le dossier annuel avec régime, plan, journaux, balance, grand livre, rapprochements, conventions, inventaires, justificatifs, écarts, décisions, états et manifeste d’intégrité | Relecture indépendante, traçabilité des réserves, visa et certification officielle séparés |

## Sécurité commune

Conserver les périmètres de lecture, la séparation entre auteur, valideur et contrôle, les dates de mandat, les refus hors périmètre et la révocation en cours de session. Distinguer systématiquement pièce locale, référence, décision et original signé. Ne jamais inscrire de donnée réelle dans les preuves publiques. Les corrections doivent conserver la référence antérieure, le motif, l’auteur et le contrôle indépendant. Les exports restent sous la garde du lecteur habilité.

## Références à qualifier

- [Contrôles Finance SYCEBNL du projet](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/blob/73dc627e9d15a16f1f7fbc8498250508f6426634/docs/CONTROLES-FINANCE-SYCEBNL-WAT.md) et [matrice](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/blob/73dc627e9d15a16f1f7fbc8498250508f6426634/docs/MATRICE-EXIGENCES-WAT.md). Ce sont des exigences internes.
- Obtenir auprès de l’[OHADA](https://www.ohada.org/) le texte de l’Acte uniforme relatif au système comptable des entités à but non lucratif et son annexe officielle. Comparer les versions et consigner les références exactes avant import.
- Obtenir auprès de la [DGI du Bénin](https://www.impots.bj/) les prescriptions et spécifications e-MECeF applicables. L’accès direct aux deux portails a renvoyé HTTP 403 pendant ce lot. Aucune conformité déclarée.

## Journal des lots

### V96 · WAT Trésorerie et WAT Contrôle

[PR #374](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/374) · afcb9b5df56ef0a1ca35e85c66142b5a33b7ef4b · [qualification](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52715137020) · [réception](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52715486399).

Dans Finance → Relevé de trésorerie par compte, choisir le compte et la période. Le report intègre les mouvements antérieurs. Les mouvements validés présentent une valeur signée, le solde progressif et un accès à la pièce. Le dernier rapprochement est comparé à sa propre date. Les montants sans compte sont exclus et les opérations concernées sont dénombrées. Un doublon de référence dans le même registre ou un écart avec le calcul du solde empêche l’export. Les lectures ne constituent pas un arrêté transactionnel.

E09 livré pour les comptes de trésorerie. E03, E04 et E05 restent à produire en partie double. Reprises #70, #71, #119–121, #127. Le scénario #203 reste une preuve de test. Prochaine dépendance documentaire, texte et annexe officiels SYCEBNL. En parallèle, poursuivre les justificatifs de conventions par projet avec les seules références habilitées.

## Cinq phases cumulatives à partir de V96

Les onze rangs précédents restent le cadre des dépendances. Le rang 1 et les contrôles indépendants s’appliquent à chaque phase. Les rangs 2 à 5 ont priorité. Une fonction indépendante peut être livrée sans ouvrir les opérations réservées.

| Phase | Rangs et exigences | Résultat à démontrer |
|---|---|---|
| 1 · Fondations | 2–4 · E01, E02, E11, E12 | Plan officiel versionné, choix SMT ou SN visé par exercice, moteur équilibré, ouvertures, imputations et automatisation sans doublon |
| 2 · Gestion quotidienne | 4–5 et 8–9 · E02–E06, E08–E10 | Opérations validées reliées aux pièces, journal, grand livre, balance, interrogation, avances, lettrage, rapprochements, créances et dettes |
| 3 · Budgets, projets et patrimoine | 6–7 et 9 · E08, E13, E14 | Engagements, analytique, dons et fonds affectés, conventions, achats, stocks, distributions, immobilisations et préparation e-MECeF |
| 4 · Clôtures et états | 10–11 · E07 | Régularisations, amortissements, provisions, contrôles, états du régime approuvé et dossier annuel de révision |
| 5 · Exploitation | 11 · E01 à E14 | Qualification professionnelle et réglementaire, formation par responsabilité et décision institutionnelle explicite de mise en service |

### Références communiquées par la Coordination

[Acte uniforme](https://www.ohada.org/acte-uniforme-relatif-au-systeme-comptable-des-entites-a-but-non-lucratif/) · [PDF référencé](https://drive.google.com/file/d/1C2btINUksN1MPl1HruTeAuwldZlOe2mu/view) · [Guide d’application](https://www.ohada.org/wp-content/uploads/2023/04/SYCEBNL-GUIDE-D-APPLICATION.pdf) · [e-MECeF](https://e-mecef.impots.bj/). Les quatre accès sont bloqués par le proxy HTTP 403. Documents à authentifier avant toute importation. Aucun numéro de compte ni régime déduit de ces liens.

### V97 · Phases 1 et 2 · projection de travail

[PR #375](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/375) · [Réception](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52717030422). Dans Finance → Comptabilité de travail, choisir l’exercice et sélectionner une ligne de balance pour lire le grand livre. Les transferts validés débitent la destination et créditent la source. Les ouvertures, recettes et dépenses signalent les contreparties à imputer. Le report cumule les mouvements historiques sans simuler une clôture. Les apports en nature et opérations sans compte sont isolés pour examen. Contrôle par pièce, solde et session, sans persistance d’écriture. E03 à E05 et E09 partiels. Plan officiel, régime, ventilation comptable définitive et contrepassations restent ouverts.

### V98 · Phase 3 · conventions, projets et décisions

[PR #376](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/376) · [Réception](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52717333836). Dans le texte d’une convention, citer les références exactes sous la forme [PROJET:identifiant] et [DEC:référence]. Dans la copie chiffrée consultée, demander la vérification des projets puis celle des décisions. Les deux lectures restent soumises à des droits distincts. Dix projets au maximum par consultation. Le lien ne vaut ni signature ni engagement. Recette isolée scripts/recette-ged.py --partners.

### V99 · Phase 2 · lecture du contrôle indépendant

[PR #377](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/377) · [Qualification](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52717828119) · [Publication](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52718150220).

Ouvrir Finance → Contrôle indépendant avec le mandat finance.control.read. Choisir les observations et saisir l’identifiant exact de la cible, ou choisir les rapports et indiquer la référence du projet. Les résultats sont limités aux cent premiers identifiants par ordre décroissant. Une opération n’est proposée que si la référence et le projet éventuellement précisé concordent. Le rapport et ses constats ne sont pas associés sur la seule base d’une période commune. Les liens vers les fiches projet nécessitent aussi la lecture des projets.

La recette locale scripts/recette-controle99.cjs couvre la séparation des mandats, le refus des données en cache, le retrait du droit et une réponse après déconnexion. Lecture seule, sous réserve des règles effectivement actives sur le serveur. #157 couvre sur émulateur les refus de modification avec une description trop courte, non textuelle ou trop longue. Les règles ne sont pas déployées par le paquet Web.

### V100 · Phases 1, 2 et 3 · rapprochement documentaire

[Source #378](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/378) · scripts/recette-tresorerie96.cjs --guide · données fictives, sans transmission. Ces pièces complètent les références antérieures malgré le refus HTTP 403. Les fichiers originaux restent hors du dépôt.

- **Fondement réglementaire.** Le texte intégral de l’Acte uniforme et l’annexe dépassent la limite de transfert de 32 Mio. Leur contenu n’a pas pu être lu. Maintenir le régime indéterminé. Avant application SMT ou SN, référencer les articles, seuils, période de référence, conditions d’option et de changement, les comptes détaillés et les modèles d’états dans l’édition applicable. Aucun seuil ni classement de l’ONG déduit des exemples.
- **Règle de gestion.** Guide d’application SYCEBNL, applications 1 et 2, notamment p. 8. Banque 52, caisse 57. Pour une cotisation d’adhérent encaissée, distinguer le produit 701 du règlement 411 d’une créance préalablement constatée sur appel recouvrable. La catégorie seule ne prouve ni le droit de recouvrer ni le solde antérieur. Dans Finance → Comptabilité de travail, chaque choix est temporaire, par pièce validée avec référence de justificatif et mode compatible. Examiner la pièce et le solde avant sélection. Aucun appel, droit d’entrée ou dépôt généré. Mobile money laissé sans numéro. Seuls les mouvements de l’exercice sélectionné sont reclassés. SHA-256 du guide bb6f4427de7a7bc426509d0520874e972d1799f02c6e62c586401fa90215da97.
- **Guide fiscal.** DGI Bénin, avril 2022, p. 5 et 7–8. Mentions de l’arrêté du 5 mars 2018, identification des parties, vente et avoir, export. Vérifier auprès de la DGI les textes applicables à la date d’émission, l’assujettissement par activité, les exceptions IFU, les groupes fiscaux, la TVA, l’AIB, les modalités d’avoir, de conservation et de certification. Le numéro d’ordre, la date, les totaux, le NIM, le code et la signature ne sont pas attestés par un JSON d’entrée. SHA-256 d4246b335a723fd57177616dcb1f44d2685bed9f7535bc789ca3a7c5f36c110c.
- **Contrat technique.** OpenAPI 3.0.1 e-MCF v1.0, InvoiceRequestDataDto et dépendances. Aucun tableau required dans ce DTO. Types, valeurs énumérées et propriétés supplémentaires contrôlés localement. Les alertes de complétude, de précision numérique et de rapprochement sont des précautions internes. Le montant comparé est la somme des paiements d’une vente FV ou EV sélectionnée, hors rapprochement automatique des avoirs. Aucun calcul fiscal, appel, identifiant de service ou émission. Confirmer la version courante de l’API et les modalités d’homologation avant intégration distante. SHA-256 d9de3f90a6ed78bb1ce970e81cfbacca780a999ddc09690c9acd893e47b47438.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52759413890 · V100 reçue à 100 % · 44dd4abf-a8f9-44e0-af04-aded0220cf1d.

### V101 · Phases 1 à 3 · dons courants à distribuer

[PR #379](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/379) · Guide SYCEBNL, application 9 p. 22. Dans la comptabilité de travail, sélectionner les dons courants après contrôle de la convention et de leur valorisation. Une recette validée en nature doit avoir une référence de pièce, un projet accessible et aucun compte de trésorerie. Le choix projette 654 au débit et 7542 au crédit dans le journal, la balance et le grand livre. La somme par projet mesure les réceptions sélectionnées, sans prouver une distribution. Aucun stock ou solde monétaire modifié. Écritures d’inventaire et de clôture exclues.
Recette isolée --gifts sur projets fictifs Ramadan et Tabaski. Les contrôles couvrent le mandat, la référence absente, le projet inconnu, la ventilation et le retrait des hypothèses. La lecture de l’annexe officielle demeure nécessaire avant de généraliser les imputations et de paramétrer le régime.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52760069302 · V101 reçue à 100 % · 959a502b-b885-4f95-a956-be60e1bf4aac.

### V102 · Phases 1–2 · Acte uniforme et plan de travail

[PR #380](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/380) · La réserve de transfert est levée. Journal officiel OHADA du 22 février 2023, acte adopté le 22 décembre 2022 et applicable à partir du 1er janvier 2024 (article 28). Les trois fichiers couvrent 105 + 203 + 130 pages. SHA-256 des pièces reçues conservées hors dépôt public.

- p. 1–105 · cc02effee74819b3797faa417ab2c4f636b94775f90d1166f61c2739b0092e2e
- p. 106–308 · 2bbcbf4be8fbc431c3df745e99912ac76f6510f38c3516380113c91c753a9863
- p. 309–438 · fc8ca03c710f61f003e442671dd6746dcaa64b6ce1fd687b399465424e3234fc

**Réglementation.** Articles 5 et 6 p. 16–17. Pour les subventions, cotisations et autres revenus, dons et legs, ressources du projet de développement et autres ressources, le seuil est de 30 millions FCFA. Le dépassement d’une catégorie ou du cumul sur deux exercices conduit au SN. L’égalité ne suffit pas au dépassement. Le SMT est prévu pour les petites entités sauf option. Annexe p. 433 pour les états SMT. Réexaminer l’applicabilité des textes et l’option documentée avant tout visa.

**Fonctionnement.** Finance → Comptabilité de travail. La simulation utilise N et N−1, dix montants distincts, sans extrapoler le registre visible d’un utilisateur à toute l’ONG. Les valeurs manquantes ne valent pas zéro. Aucun paramètre institutionnel enregistré. Le plan détaillé p. 77–105 a été transcrit par reconnaissance optique, avec confrontation des codes et relecture ciblée. Les 1 132 clés de recherche comprennent les regroupements et les subdivisions. Le 4555 figure deux fois p. 89 avec des libellés différents. Les deux libellés restent consultables, sans création d’un code de remplacement. Une relecture comptable exhaustive reste requise.

**Moteur.** Consultation des comptes 52, 552, 57 selon la nature du support (p. 220, 224, 228). Comptes 411 ou 701 selon le droit de recouvrement et l’écriture antérieure (p. 333). Dons en nature à distribuer en l’état à la valeur actuelle, 654/7542 si récurrents ou 832/8415 sinon (p. 329). La balance sépare ouverture débit et crédit, mouvements et soldes (p. 75). Tests --plan, --book, --guide et --gifts. Les références fiscales V100 restent distinctes. Aucun livre définitif, paramètre fiscal ou régime de l’ONG n’a été produit.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52763492754 · V102 reçue à 100 % · 4aa90db6-35bb-4470-b588-888fdc650232.

### V103 · Phases 1 à 3 · contrôle croisé des enveloppes et des pièces

[PR #381](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/381). Finance → Comptabilité de travail → Budgets. Le rapprochement retient les dépenses validées à date, selon l’exercice, le projet lisible et la catégorie. Les lignes sans budget unique sont affichées séparément et exclues du décaissé identifié. Les tableaux historiques par enveloppe ne sont pas additifs. Le solde provisoire ne tient pas lieu de crédit disponible au sens de l’article 12, tant que les engagements non payés ne sont pas connus.

Dans Achats et recettes, examiner la pièce et choisir la contrepartie d’une opération simple. Achat, règlement de fournisseur et recette sont distingués. Les comptes de tiers 4011, 412, 4732 et 475 supposent une dette ou créance déjà constatée. Les pièces ventilées, immobilisées ou fiscalisées restent à instruire. Aucun achat ou mouvement de stock réel. Les calculs ne modifient ni les budgets ni les opérations. La recette --posting couvre le chevauchement, les pièces manquantes, les projets non visibles et le retrait de mandat. Le test 177 charge désormais le filtre partagé avec le calcul, sans changement des assertions.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52764323671 · V103 reçue à 100 % · c4a47177-d932-47ed-ba25-831d12f3b75d.

### V105 · Engagements et solde disponible de travail

[PR #383](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/383). Finance → Comptabilité de travail → Budgets. Référence et date du bon, montant intégral, sélection des paiements validés documentés de la même enveloppe. La simulation calcule le reste engagé et le disponible après décaissements et engagements restant dus. Si une dépense relève de plusieurs budgets, les disponibles concernés sont suspendus. Aucun rapprochement automatique par montant, aucune transformation d’une demande en engagement. Les dépenses hors enveloppe et les engagements non saisis limitent l’interprétation des soldes. Le test --commitments couvre les paiements partiels, le refus des doublons, l’arbitrage et le retrait. Aucun budget institutionnel modifié.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52811325261 · V105 reçue à 100 % · 12dbc524-ef47-4c63-9d6f-eb506fc01656.

### V106 · Ventilation, reports et corrections

[PR #384](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/384). Dans Comptabilité de travail → Achats et recettes, répartir une pièce documentée entre un et douze comptes compatibles. Le total doit égaler la pièce. Les avances et acomptes restent distincts des achats. Une correction de ventilation exige un motif. Le journal conserve les lignes initiales, leur contrepassation négative et la nouvelle ventilation. Le grand livre et la balance reprennent ces lignes. Le tableau des à-nouveaux décompose les reports des opérations visibles. Il ne crée aucune clôture et ne certifie aucune balance antérieure. Recette --split réussie.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52811854008 · V106 reçue à 100 % · 78413a43-ccec-445c-b6f1-676ae4a22e46.

### V107 · Persistance du dossier de travail

[PR #385](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/385). Finance → Comptabilité de travail → Sauvegarde chiffrée du dossier. Export local .watb des choix, ventilations, motifs et engagements, sans identifiants de connexion. Clé dérivée d’une phrase distincte de 16 caractères minimum par PBKDF2 SHA-256 à 600 000 itérations. AES-GCM avec sel et nonce aléatoires. Garder la phrase séparément sur un appareil de confiance. Aucun dépôt distant ni récupération de phrase. Le registre en ligne doit être confirmé sous le même compte, sur la même origine, avec le même exercice et le même contexte de données. Une modification de ces sources peut donc empêcher la reprise. Ce fichier n’est ni un livre officiel ni une archive probante. Recette --vault avec restauration, altération et changement de compte.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52812227409 · V107 reçue à 100 % · 9fbfe776-6891-46b2-ab78-f1687759c2a8.

### V108 · Règlements de tiers et reports d’ouverture

[PR #386](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/386). Dans Finance → Comptabilité de travail, imputer la pièce monétaire justifiée à un compte de tiers, puis ouvrir Lettrage des dettes et créances d’ouverture. Les règlements entiers doivent relever du même compte, du même tiers et du même projet. Renseigner la référence de la pièce antérieure et le solde d’ouverture documenté. Les écarts de libellés de tiers doivent être vérifiés sur les originaux. Le rapprochement interdit la réutilisation d’un règlement et le dépassement du solde. Délettrer avant correction.

Le rapprochement couvre les comptes 4011, 411, 412, 4732 et 475. Les reports complémentaires alimentent la balance et le grand livre avec une contrepartie provisoire d’ouverture, sans mouvement de trésorerie. Les règlements ventilés entre plusieurs comptes restent à examiner séparément. Aucun lettrage officiel, aucune écriture définitive. Test --match sur données fictives, solde partiel, tiers différents, dépassement et retrait.

[Construction Android V108](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52812218319) · artefact 18265504069. Pilote staging non signé, révision 7ff66419d8896e131e078e1de04929f2a6bc7df0. SHA-256 de l’APK f5b11be37b925287622a5561bcb86471ff89f30d6ab6f519fa333b710303211b. Identifiant stable, variante non débogable, alignement et présence des quatre raccordements financiers contrôlés. Aucune signature institutionnelle ni nouvelle qualification physique.

Le contrôle de reprise combinée a retrouvé sur données fictives les deux soldes résiduels de 30 FCFA, puis refusé le même fichier après modification de l’enveloppe. Le lettrage et les engagements ont des finalités distinctes. Ne pas additionner leurs restes pour estimer une dette.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52812630757 · V108 reçue à 100 % · c15d010c-f57f-44f4-84fd-94e598e1f75f.

### V109 · #386 · d2ab649
Recette sous habilitation. Lettrage de la seule part ventilée au compte de tiers, accès aux pièces et règlements complémentaires. Essai --shares sur données fictives, 18 sur 30 puis solde de 30 sur un report de 48. Aucune écriture définitive.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52815757543 · V109 reçue à 100 % · 137acfc9-2dad-4838-852d-e238a95ef8da.

### V110 · #387 · 5c10adb
Dossier de travail → Sauvegarde chiffrée → Reprendre les soldes du dossier précédent. La source .watb est liée au titulaire, à l’origine, au périmètre et aux registres. Conserver le fichier antérieur et exporter le nouvel exercice après reprise. Les engagements ne sont pas dupliqués. Les comptes de gestion alimentent une rubrique de résultat en attente d’affectation. Test --carry sur deux exercices fictifs, solde fournisseur 80 moins 50 puis 30, rejet du mauvais exercice et du report majoré. Simulation locale, sans clôture ni synchronisation distante. Restent notamment le rapprochement bancaire détaillé et le stockage institutionnel sous habilitation.
APK WAT Recette V109 · compilation https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52815862425 · code d2ab649 · application isolée essai109, API 24+, signature temporaire v2/v3 vérifiée, clé non conservée. SHA-256 signé d2bcd31a7de5fdacc3bf719677323710ed61d8466399fa38b2028347b01b06e5. Pas de recette physique supplémentaire.
Essai Chromium isolé · export .watb de la cotisation fictive 2024 puis reprise en 2025, résultat antérieur visible. Scénario repriseUI110.cjs dans le lot chiffré.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52816488739 · V110 reçue à 100 % · 57b5435b-f0d0-4e33-ba15-0cd5c87320c8.

### V111 · #389 · 9cd0f28 · intègre #388 et fc4ac1b
Relevé de trésorerie par compte → banque ou mobile → Calculer le relevé → Pointage détaillé. Environnement de travail local sur données fictives, 500 lignes par registre. Référence, montant signé et date pour le pointage automatique unique. Contrôle manuel des décalages, lignes isolées et export CSV. Recette --bank. Aucun rapprochement officiel ni envoi des lignes au serveur.
Sources OHADA et DGI, trois parties de l’annexe et de l’Acte, deux guides et spécification JSON, accompagnées des empreintes APK et CSV. Archive chiffrée 305662816e65bb0633a080c0de38e054295454dc, branche archives/cycle18-ade506d-sources. Réserves professionnelles, institutionnelles et réglementaires maintenues.
Sous Pointage détaillé, conserver ou reprendre le pointage chiffré après comparaison. Choisir les mêmes dates et le même compte sur le second appareil, avec le même titulaire, la même origine et les mêmes registres. Le fichier WAT-pointage est distinct du dossier annuel WAT-travail. Le transfert est manuel et la phrase doit rester séparée. Le CSV de contrôle est en clair. Essai Chromium --bank-file, reprise du pointage manuel et du reliquat, refus hors période. Aucun test physique demandé. La synchronisation automatique distante reste en réserve, faute de stockage comptable distant autorisé. Ni validation ni clôture.
Validation du jour civil sans conversion de la date locale. Le test --bank couvre notamment le rejet du 29 février 2025.

**Conservation chiffrée** · Restauration réservée au dépositaire. Utiliser le fichier Cycle18.tar.gpg du lot et son empreinte SHA256SUMS, puis contrôler le manifeste intérieur. Aucune clé dans le dépôt.

- [Plan de relecture V102](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/tree/efd032dc68dc3533f62ac2e2b4c1b568642fc4cd) et [pilote non signé V108](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/tree/308cf7a41cecd2f0107705aff057a410292342a1).
- [Web V109](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/tree/b6ef3fc8309df9360db6a49167a1478e424614c4) et [Web V110 avec APK signé V109 et scénario de reprise](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/tree/a33c9e4c1332db667de7365a35bdaee037ebcdd5).
- [Sources réglementaires et techniques avec empreintes des trois livrables](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/tree/305662816e65bb0633a080c0de38e054295454dc).
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52818514221 · V111 reçue à 100 % · 6a89ab62-4335-411f-9e19-296ac1b7ee19.

### V112 · #390 · 261db39
Sous habilitation, sauvegarde volontaire dans le navigateur sur appareil de confiance. Le dossier annuel et le pointage restent distincts. Le contexte authentifié détermine la clé de recherche. Trois révisions chiffrées par contexte. Contrôle atomique de la version de départ et rejet des doublons, sans secret persistant. Retour à une sauvegarde antérieure possible. Conserver aussi le fichier .watb avant nettoyage ou changement du registre. Scénarios --versions et --bank-local dans Chromium sur données fictives. L’adaptateur local ne vaut pas stockage institutionnel. Les droits du serveur, la traçabilité opposable et la synchronisation distante restent à qualifier.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52819922892 · V112 reçue à 100 % · e9cb2aa4-a1c4-40f5-a992-606670c56692.

### Préparation du stockage après V113 · recette sans réseau
[Scénario exécutable](synchro-finance113.mjs) avec Node 24 et le ZIP Web V113. Le code de chiffrement et de gestion des révisions provient du paquet reçu. Deux clients fictifs partagent un stockage en mémoire. La réponse perdue après la seconde écriture a été rejouée sans troisième enregistrement. Collision, version dépassée, accès révoqué, attestation absente et écriture en lecture seule refusés. Aucune communication avec Firebase. Les mandats et l’attestation sont simulés. Le second scénario conserve le message chiffré sur disque dans SQLite après fermeture, empêche son écrasement et le retire après réception de son identifiant. À prévoir avant connexion distante, portage de cette file dans le navigateur, transaction atomique durable réunissant version, reçu et journal, vérification serveur des habilitations et de l’attestation à chaque requête, qualification des rôles de validation et de contrôle et approbation de la rétention. Aucun livre officiel.

### V114 · #392 · 0fc1751
Sur appareil de confiance, dossier annuel ou pointage → Sauver et mettre en attente. La révision et la file sont écrites ensemble dans IndexedDB. Une version en attente par contexte, conservée à la fermeture, reprise avec la même phrase. Retrait explicite possible. Aucune transmission automatique. Les fichiers .watb restent nécessaires en cas de perte du navigateur.
Banc isolé scripts/finance-file114.cjs et --bank-queue. Passage du navigateur à SQLite sur données fictives, retour arrière atomique de la version, du reçu et du journal après interruption, reprise sur reçu correspondant, préparation, validation puis contrôle par trois acteurs simulés. Les décisions portent sur une révision opaque de recette. Aucun mandat, visa ni service institutionnel actif. Restent la vérification réelle des attestations, le stockage autorisé et la politique de rétention.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52865438190 · V114 reçue à 100 % · 7205b129-c373-4a16-b864-736543b11a97.

### V116 · [#394](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/394) · 5dfe643
Dossier annuel → Budgets → Flux et engagements par projet. Accès conjoint aux projets, comptes, budget et opérations. Les pièces validées sont comptées une seule fois, avec leur dernière imputation et accès au contrôle de l’original sur appareil. Les engagements propres au projet sont diminués des acomptes liés. Nature et exceptions séparées. Recette --flows sur données fictives incluant une correction ventilée, un acompte et un projet exclu. Projection de gestion, sans attestation de fonds disponibles, rapprochement officiel ni état réglementaire.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52866018490 · V116 reçue à 100 % · 4b69224a-2c7c-4496-95ca-a824900a3b34.

### V117 · [#395](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/395) · bbf5c85
Révision annuelle dans le dossier de travail. Rapprochement des soldes d’ouverture, des flux externes et du solde de fin de période. Les virements internes ne gonflent pas les flux. Les mouvements imputés des classes 6 à 8 sont présentés séparément des rubriques provisoires. Consultation des corrections, références manquantes et exclusions. Essai --annual-review sur données fictives avec écart bloquant. Ni états réglementaires SMT ou SN, ni affectation du résultat, ni clôture. Prochaine étape, préparer les ajustements documentés et le dossier de révision sous contrôle indépendant.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52866427596 · V117 reçue à 100 % · 6494b9b2-24cf-4b51-80a8-35478330de4d.

### V118 · [#396](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/396) · 44e692a
Arbitrage explicite local des versions annuelles et pointages. Écarts par rubrique, confirmation avant nouvelle version et conservation de la précédente. Banc --two-devices avec deux profils Chromium séparés, aller-retour de données fictives via SQLite, reçu altéré refusé, conflit concurrent et restauration. Aucun service distant actif. Aucune habilitation institutionnelle déduite.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52868702848 · V118 reçue à 100 % · dbb095c0-a186-42e8-b018-71673c1dc526.
V119 • #397 • 39e29c1. Le portail vérifie les lectures serveur sur documents fictifs selon les droits du profil de recette après App Check. Aucun octroi ni écriture. Attestation des responsables à qualifier en session. Le pilote Android non signé utilise un code de version supérieur aux anciens pilotes.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52869355856 · V119 reçue à 100 % · e14a7006-c39c-4636-8990-008291a3c0e7.

V120 • #398 • 8130238. Révision annuelle, comparatif SMT temporaire selon l’annexe p. 435 avec écarts aux flux visibles. Aucun régime choisi. Voir [dossier professionnel](SYCEBNL.md) et [registre des réserves](RESERVES.md).
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52869762554 · V120 reçue à 100 % · aaefc721-4049-4101-b99a-ca3e303dde06.

### V121 · #399 · 47a0416
Finance → dossier chiffré → Originaux des écritures validées. Avec finance.manage et les lectures nécessaires, rattacher les octets fictifs aux opérations et transferts validés par SHA-256. Maximum cumulé de 640 Kio et limite WATB1 inchangée de 1 Mio. L’original est couvert par la révision et le reçu de la file. Extraction binaire explicite sur appareil de confiance. Aucun transfert distant, ni recopie automatique à l’exercice suivant.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52871704188 · V121 reçue à 100 % · 017682af-eb58-4573-8da0-dbc347577ef5.

### V122 · #400 · 1f0f639
Révision de travail. Saisies d’inventaire, amortissement linéaire au prorata mensuel, stock au coût unitaire retenu, provision, dette, créance, dépréciation ou régularisation manuelle. Motif obligatoire, codes distincts hors trésorerie, contrepassation motivée et intégration aux journaux, grand livre, balance et révisions. Aucune clôture ni validation automatique des imputations.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52906278886 · V122 reçue à 100 % · 602ae6bf-d994-4607-aca7-2c3e9d4d1948.

### V123 · #401 · 1fa64b1
Bilan SMT comparatif p. 434. Liaison du résultat KZC à HB, totaux par colonne, écart actif-passif et comparaison caisse et banque aux soldes du livre. Moyens de paiement non classés isolés. Les montants restent temporaires et l’équilibre arithmétique ne constitue pas un visa.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52906539658 · V123 reçue à 100 % · 3963b6e4-9697-40b2-a469-dda5eee18218.

### V124 · #402 · 162867b
Feuilles de travail SMT, annexe p. 436–437. Note 2 partielle sur ajustements actifs avec contrôle du montant GB. Note 4 par banque et caisse, mouvements corrigés et ventilation par contrepartie. Contrôle du solde de report, export CSV explicite sous droit de gestion. Les avoirs mobiles ne sont pas assimilés à une banque.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52906832799 · V124 reçue à 100 % · fd29aef1-9889-4433-baf2-335e5bb2b67d.

### V125 · #403 · 6d094a2
Fiches et plan linéaire par bien, calcul mensuel plafonné sur la durée d’utilité avec mois de service et de sortie inclus, rapprochement GA et inscription proposée au journal par le gestionnaire. Le dossier chiffré porte les fiches. Une sortie modifiant une dotation déjà liée exige sa contrepassation motivée. Le prix documenté ne crée pas d’encaissement. Traiter séparément les dépréciations et faire valider la méthode.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52908395572 · V125 reçue à 100 % · ede6b925-d396-43d4-8825-929da2267b0b.

### V126 · #404 · 1f157c0
Échéancier des reports lettrés et des créances et dettes d’inventaire. Dotations par référence fictive. Écarts aux postes GC, HD et HA. Synthèse annuelle imprimable sans les identifiants des tiers. Les soldes des créations d’inventaire restent bruts jusqu’au rapprochement des règlements. Les montants du bilan et du résultat sont temporaires.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52908651516 · V126 reçue à 100 % · d8b99eb3-aebd-4de7-bb46-6cff01a73e26.

### V129 • R03 · suivi des flux SN

Associations, modèle de travail p. 348. Les recettes et dépenses sont classées manuellement par révision active de pièce. Les mouvements internes sont exclus. La sauvegarde locale et le report reprennent les classements. Un reclassement est requis après correction. La comparaison N−1 reste vide sans dossier repris. Export CSV de travail. Les ouvertures tardives, exceptions et montants non classés nécessitent une revue avant rapprochement. La recette `--flows-sn` couvre également le sens des flux et les références invalides.

e-MCF • rapprochement local des prix × quantités entières et paiements des brouillons de vente, avec revue manuelle des taxes spécifiques, AIB et quantités fractionnaires. Aucune demande à la DGI. Les règles fiscales et l’homologation restent réservées.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52910069026 · V129 reçue à 100 % · 7c947fca-3b38-48c8-b288-8673a6368425.

[V130](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52944611459) · R03-SN-F · ventilation multiple par pièce et export détaillé en staging, sens et montant contrôlés. Validation du classement par le professionnel requise.

[V131](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52945290630) · R03 · comparatifs SN, contrôle de cinq écarts et export de travail reçus. Restent les notes détaillées, le traitement des comptes mixtes et la revue professionnelle.

[V132](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52946038751) · R06 · consigne et lien copiables en staging. Registre lié aux interfaces sous transport de recette isolé uniquement (9fad198). Reprise en mémoire sur perte réseau, dédoublonnage, inscription et confidentialité contrôlés. Aucun envoi distant ouvert.

V137 · R03 · inventaire CSV comparatif dans le dossier SMT, variation sur achats, contrôles des ajustements et écarts aux rubriques. [Réception](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53074331408). Les soldes absents restent à établir et le recensement physique reste à attester.

### V139 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53099801990)

PR #418 · ab5a3de30eec008ed1c095f83798bee1baa38a76 · Worker 57bc4495-ba4b-4255-9b63-f699252401ff · retour d306d20c-f452-4bf4-a072-2700ffe63d4d. Sondes 401/404. R03 · Ventilation signée des comptes mixtes SN y compris soldes nuls, références et plafonds, état de travail seulement. Validation des imputations et du régime réservée.

Suite — R06 · Qualifier les plafonds NH-DO-01 et l’arrêt à échéance hors ligne.

### V141 · [Réception](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53101571324)
Annexes comparatives de travail sur les comptes présentés. Une ventilation est rapprochée de la ligne du journal par référence ou alias, avec contrôle du sens et du total par ligne. Une concordance de montant ne prouve pas l’authenticité de l’original. Sur les comptes CI, CW, CX, présenter les mouvements par projet hors reports. Ne pas assimiler le mouvement d’un compte mixte à une affectation définitive. Visa professionnel requis.

### V143 · [Réception](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53102946786)
Rapprocher manuellement une sortie avec une recette intégrale de même montant au plus tôt à la sortie et documentée dans le journal. Si un lien ne concorde plus, délier puis sélectionner à nouveau la pièce après examen. Sauvegarder la révision chiffrée. Les versements fractionnés et la qualification comptable de la cession restent à examiner. Dans l’échéancier, consulter les parts lettrées et contrôler la copie locale. Aucun encaissement généré.

### Contrôle des observations
Le chemin de consultation paginée de registre121.mjs permet de retrouver les observations antérieures malgré une nouvelle révision. La consultation ne signe et ne clôture aucune écriture. Validation du mandat de contrôle et des durées de conservation sous garde institutionnelle encore requise.

### R03 · Cessions fractionnées
Dans une fiche de bien sorti, vérifier puis relier chaque recette entière validée, imputée, portant une empreinte unique. Pour les fractions, même tiers et même projet. Chaque versement est déduit du reliquat et le dépassement est exclu. Renseigner l’échéance et sauvegarder la révision chiffrée. Une pièce modifiée suspend le rapprochement. Les anciens liens intégraux restent lisibles. Aucun versement ni écriture de clôture généré.

### R01 et R02 · Suite d’une observation
Sur le registre SQLite de recette, respond rattache l’empreinte de la réponse à une révision ultérieure du même dossier. Seul le préparateur de cette révision peut répondre avant sa validation. Le contrôleur de la nouvelle révision peut constater la levée après validation et contrôle séparés et en l’absence d’une nouvelle observation sur cette révision. Une réponse ne vaut jamais levée. La piste paginée expose les états open, answered et cleared et conserve les références sans contenu documentaire. Aucune route publique.

### V149 · R03 · PR #430
Sur la fiche du bien sorti, saisir le compte détaillé 21 à 24 et proposer la sortie. Rapprocher les débits d’origine, les dotations liées et les reçus au 4851/4852. Le journal de travail reprend coût, amortissements, VNC (811/812), produit (821/822) et créance. Les versements déjà enregistrés restent les seuls encaissements. L’échéance est obligatoire sur le reliquat. Les écritures manuelles concurrentes détectées et les pièces incompatibles suspendent la proposition. Contrôle Chromium --sorties149 réussi (partiel, solde, doublon, pièce changée, imputation).
Relecture requise pour le rattachement individuel aux soldes agrégés, les cessions hors de ces familles, les règlements interexercices et les rubriques SN/SMT. Aucun visa automatique.

### V153 · PR 434 · R03
Dossier de travail, lettrage. Solde individuel par tiers, projet et compte. Les reports issus des dettes 4011, créances 411/412/4732/475 et des cessions 4851/4852 reprennent l’origine, le reliquat et les pièces des versements. Aucun nouveau mouvement pour le report déjà inclus dans la balance. Lier les tiers par code au dossier avant reprise, les cessions sans versement peuvent indiquer un acheteur hors projet. Le contrôle interexercices rejette les identifiants répétés et empreintes SHA-256 déjà lettrées. Le périmètre est celui des dossiers repris et des écritures identifiées. Les soldes hors lettrage restent à contrôler. Chromium --tiers153 et extension report 4852 réussis, aucun livre officiel ni clôture.

### R03 · rapprochements de travail · PR 437
Dans Trésorerie, ouvrir « Contrôle des tiers, banques et caisses ». Les comptes 4011, 411, 412, 4732, 475, 4851 et 4852 rapprochent les soldes des fiches suivies et les soldes signés du grand livre, à l’ouverture et à la date d’arrêté. Les mouvements non rattachés restent visibles même quand les écarts se compensent. Le détail renvoie aux pièces. La feuille distingue le dernier contrôle validé de l’exercice et les mouvements enregistrés ensuite. Deux contrôles le même jour sont signalés comme ambigus. Export CSV sans correction automatique. Contrôle Chromium --collectifs réussi avec dette non lettrée et solde bancaire recalculé à la date du relevé. Les états restent soumis au contrôle professionnel.

### V157 · Rapprochement des dossiers de campagne au livre de travail

Dans Trésorerie → livre → Ramadan et Tabaski, sélectionner 1 à 40 JSON de campagne. Une empreinte de facture doit désigner une seule dépense validée de même montant et projet, puis une écriture active à la date du livre. Détail des débits et crédits, rubrique du compte SN si univoque, écart de stock et dernier contrôle de compte. L’export de gestion répète le montant de la facture par ligne, ne sommer que les colonnes débit et crédit. Le contrôle des pièces locales chiffrées reste réservé à la gestion. Les pièces non rapprochées des comptes collectifs indiquent aussi leur référence. Aucune imputation automatique, ni certification des annexes SMT ou SN.

### V158 · Pièces et soldes
Dans le livre de travail, ouvrir « SMT et SN · justifier les soldes ». Les comptes à revoir sont sélectionnés à l’ouverture. Décocher pour afficher les autres. Les cumuls signés conservent les contrepassations. Comparaison au journal SMT des banques et caisses, signalement des flux manquants, des ventilations à rapprocher et des empreintes absentes ou réutilisées dans l’exercice. CSV du périmètre affiché sous gestion. Revoir les reports séparément. La concordance des références ne certifie ni le contenu ni l’exhaustivité des états. Correction du lien vers la rubrique SN par solde de compte dans le détail des lots.

### V159 · justification du changement d’exercice

Reprendre le dossier chiffré N−1 dans le livre de N. Dans « Justifier les reports », examiner les soldes signés par destination, les lignes de N−1 et les références d’origine. Les comptes de gestion sont regroupés en résultat à affecter. Les mouvements d’ouverture ajoutés manuellement restent à justifier. Sans dossier antérieur, la comparaison reste indisponible. Les opérations antérieures exclues du livre sont signalées. Pour les tiers, rapprocher le reliquat de N−1 des paiements de N et du reste ouvert sous droit Projets. Export CSV sous gestion. Le report antérieur à N−1 exige son dossier source. Aucun arrêté des comptes.

### V160 · Reports historiques et proposition de résultat

Dans le livre N, après import de la sauvegarde chiffrée de N−1, ouvrir « Justifier les reports », puis les périodes antérieures imbriquées. Le calcul utilise les exercices effectivement inclus dans la chaîne du dossier, sans modifier le format WATB ni recréer un historique absent. Chaque période permet de remonter aux pièces, de rapprocher débits et crédits du journal et de la balance, la banque et la caisse SMT et les contrôles SN. Les montants de N−1 saisis en GD et GE se comparent désormais aux livres repris.

Les comptes de gestion de N−1 sont séparés du résultat antérieur non affecté. La Trésorerie habilitée peut préparer sur chaque période une part de l’excédent ou du déficit et exporter le reliquat proposé. Les écarts de reprise, les imputations en suspens à solde non nul et les pièces exclues du livre bloquent cette proposition. Les contrôles SN restent conditionnés aux rubriques et flux renseignés. Aucun enregistrement, visa, arrêté ni modification des livres. La relecture professionnelle et la décision d’affectation demeurent obligatoires.

### V161 · Dossier annuel
Le CSV de contrôle réunit hypothèses SMT/SN, flux, fonds, pièces, exceptions, balance et reports selon les exercices chargés. Examen professionnel des écarts requis. Aucun report ou résultat affecté par cet export. Chromium --revision161 réussi.

### V162 · Contrôle du dossier annuel
Chromium --liaisons162 vérifie la fiche, le retrait de mandat et le suivi des quantités. En poste privé, circuit162.test.mjs relie deux révisions et leurs originaux aux événements, sans enregistrer le contenu des documents. Lien facultatif à l’ouverture pour conserver les anciens dossiers. Une fois lié, aucun retrait de cible à la réponse ou à la levée. L’original peut évoluer à la réponse. La levée doit conserver celui de la réponse sur cette révision. Quatre incohérences refusées. Aucune attestation institutionnelle.
V163 · Contrôle préparatoire e-MCF. Correspondance par désignation normalisée, groupe fiscal et prix, regroupement des doublons de ligne pour le plafond des retours. Deux avoirs de contenu identique nécessitent une revue manuelle. Reste à relier les remboursements aux références de journal et à confirmer règles fiscales, assujettissement et homologation DGI.
