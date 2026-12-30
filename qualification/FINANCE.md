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
