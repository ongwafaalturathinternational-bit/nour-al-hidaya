# État fonctionnel des quinze espaces · V95

Les quinze entrées correspondent aux choix de profil de lib/espace.js. Une réception Web démontre la livraison du parcours indiqué. Elle ne certifie ni l’ouverture d’un mandat ni la disponibilité de toutes les fonctions du rôle. Les numéros V renvoient aux [réceptions enregistrées](../REPRISE.md).

| Espace | Fonction documentée et preuve | Reste à établir avant clôture complète |
|---|---|---|
| Présidence | V84 · indicateurs de rapprochement des campagnes | Concordance avec les décisions habilitées et le registre distant |
| Secrétariat général | V91 · consultation des décisions citées dans un PV | Correspondance à l’original adopté et signé |
| Trésorerie et comptabilité | V94 et V95 · mouvements datés, références et rapprochement des pièces | Liaison serveur des pièces et contrôle de clôture atomique |
| Contrôle financier | V93 à V95 · neuf indicateurs, écarts et empreintes partagées | #207 reste sur émulateur pour les écarts par révision |
| Responsable de projet | V95 · consultation des transferts citant une opération du projet, sous droits Finance et Projets | Couverture des transferts historiques sans référence explicite |
| Agent terrain | V88 · comparaison des présences et distributions | Registre distant de terrain suspendu |
| Action sociale | V83 et V84 · rapprochement de dossiers de campagne | Accès nominatif et retours sous mandat, sans transaction réelle |
| Formateur | V85 et V89 · reprise individuelle et suivi des absences | Corrections et évaluations sous mandat actif |
| Apprenant | V94 · files hors connexion des résultats et devoirs | Retour de correction sur travaux remis |
| Administration pédagogique | V92 · rapprochement des reçus d’admission | Admission indépendante sous mandat de décision |
| Volontaire | V88 · rapprochement des affectations et présences selon accès | Validation de mission et restitution individuelle |
| Documentation | V87 et V90 · comparaison locale des originaux et révisions | Archivage officiel et synchronisation habilitée |
| Achats et stocks | V83 et V86 · écarts et pièces communes | Validation des retours et service transactionnel isolé |
| Partenariats et communication | V90 · contrôle des pièces documentaires, périmètre partagé | Lien convention, projet et décision à démontrer |
| Formation islamique | V89 · suivi pédagogique partagé | Visa des neuf leçons et 44 questions avant diffusion |

## Finance · parcours V95

Dans le formulaire de transfert, choisir les comptes, puis éventuellement une opération validée rattachée à l’un des deux comptes et à un projet visible. Choisir le fichier local si disponible. La référence bancaire reste intacte. La référence d’opération et l’empreinte sont inscrites dans le motif, visible dans le registre financier. La limite de 500 caractères inclut ces mentions.

Les deux comptes et la référence du transfert restent consultables dans son détail. Depuis le journal, le tableau projet ou la recherche par fichier, ouvrir la pièce et la comparer à l’original. Les transferts ne sont pas ajoutés aux recettes ou dépenses. La citation est documentaire. Le serveur ne certifie pas le lien. Une pièce commune seule ne rattache pas un projet. Les anciens transferts restent inchangés.

Recette isolée scripts/recette-transfert95.cjs avec passerelle simulée. Contrôles du compte, du mandat projet, de la recherche inverse, d’un original conforme et d’un fichier différent. Aucune transaction réelle. [PR #373](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/373) · [Qualification](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52710112568).

## Reprise historique ciblée

**#207** · Le rapport de reconstruction dans workers/finance-api/src/rebuild-firestore.mjs compare les valeurs par support, période et révision. Le test 148 de la qualification V95 a réussi sur émulateur. La V95 Web ne publie aucune route de reconstruction distante.

**#65** · La mention historique de recette téléphonique entièrement à faire est dépassée pour les cas suivants. Les étapes 27 et 28 du [journal](../REPRISE.md) établissent la conservation de la réflexion après fermeture hors réseau et son arrivée sur PC avec l’APK V74. L’étape 16 établit le score synchronisé du quiz Web V72. Cela ne prouve pas une reprise du quiz hors réseau après fermeture. Conserver séparément les réserves physiques sur la modification pendant l’envoi, la reprise sur deux onglets et la séparation de deux comptes. Ne pas rejouer les étapes acquises.

[Réception V95](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52710427356) · 9d97c12c-9632-4116-b29d-5b4c75378966. Les 657 tests et le parcours navigateur ont réussi.

## Complément de réception V97 à V101

- Trésorerie et comptabilité · [V97](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52717030422) livre la balance de travail et le grand livre. [V100](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52759413890) ajoute les cotisations et les contrôles locaux de brouillons fictifs. Les hypothèses sont réversibles. Les réserves sur le régime et les pièces distantes restent ouvertes.
- Partenariats · [V98](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52717333836) relie les références explicites des conventions chiffrées aux projets et aux décisions consultables. Aucun pouvoir de signature ajouté.
- Contrôle financier · [V99](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52718150220) livre la consultation des observations et rapports. Les règles #157 restent qualifiées sur émulateur.
- Projets et trésorerie · [V101](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52760069302) distingue les dons courants à distribuer des entrées de trésorerie. Les deux mandats de lecture sont nécessaires. Le rapprochement des quantités avec la réception physique et les retours reste ouvert.

Les autres réserves V95 restent inchangées, notamment les mandats Nour. Détails dans [le registre financier](../FINANCE.md).

## Complément de réception V102–V104

- Trésorerie, contrôle et projets · le [plan et les critères SMT/SN](../FINANCE.md) restent des aides au contrôle. Les correspondances multiples entre dépenses et enveloppes n’augmentent pas le décaissé identifié. Les justificatifs et les arbitrages restent requis.
- Formateurs · [PR #382](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/382). Dans le bilan individuel du groupe, consulter les cours manqués. Chaque date demeure visible. Les actions de lecture et de préparation apparaissent une seule fois par référence de leçon, sur la dernière absence de la période. Une séance future déjà repérée sur les pages consultées est signalée en heure du Bénin. L’absence d’indication ne prouve pas l’absence de séance. La préparation requiert toujours le mandat de planification. La recette isolée --monthly --grouped n’a envoyé aucune inscription ni présence supplémentaire. Aucun élargissement des visas, des droits ou de l’accès aux travaux personnels.
[Réception V104](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52764983193) à 100 %. Les réserves physiques de #65 et le visa des neuf leçons restent inchangés.

## Suite V105 à V108

- Trésorerie et contrôle financier · engagements, règlements partiels, ventilation et contrepassation des ventilations, sauvegarde locale chiffrée et lettrage des soldes d’ouverture sur pièces. Les parcours et les références de réception sont dans [FINANCE.md](../FINANCE.md).
- Responsables de projets et campagnes · rapprochement par projet visible, exercice et catégorie. Le traitement d’une enveloppe concurrente reste soumis à arbitrage. Aucun achat, stock ou bénéficiaire modifié.
- La conservation en fichier local ne remplace pas le registre atomique réservé à l’émulateur. Les réserves #207 et #252 demeurent ouvertes.

## V113 · Nour Al-Hidaya · [#391](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/391) · 1fd4d97
Mes progrès → Mon suivi personnel. Reprise du quiz, des pratiques, des réflexions et des versions écrites privées, par leçon disponible. Une file locale non vide est signalée sur la leçon concernée. Recette Chromium isolée scripts/nour-suivi113.cjs. Seul le titulaire Apprenant accède à ce suivi. Il ne vaut ni remise à un formateur ni ouverture des travaux personnels au parrainage. Les contenus sous visa restent exclus.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52861056574 · V113 reçue à 100 % · 53029b64-8ccc-40ae-8519-631e8f8984a2.

## V115 · Nour · [#393](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/393) · dedec71
Historique habilité → Retrouver les cours manqués. Calendrier parcouru au-delà des absences connues. En cas de coupure sur la suite, références disponibles conservées, calendrier signalé incomplet et préparation suspendue. Le lien de révision transmet uniquement le numéro de leçon 1, 2 ou 7. Le destinataire ouvre sa propre session Apprenant, après règlement. Aucun envoi automatique, aucune transmission de dossier ni preuve de présence. Recette Chromium scripts/nour-rattrapage115.cjs. Les mandats de correction et les neuf nouvelles leçons restent réservés.
Publication https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52865807892 · V115 reçue à 100 % · 19c8166b-3750-4e92-9318-64f5a5380a75.
