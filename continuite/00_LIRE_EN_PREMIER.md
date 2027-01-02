# Continuité permanente inter-IA — ONG Wafa Alturath
Initialisation : 31 décembre 2026. Actualisation : 1er janvier 2027 (reprise présidentielle). Dossier documentaire, ni publication applicative ni nouvelle autorisation.
[Coordination générale · bilan V162 et V163](BILAN_COORDINATION_V163.md) · Dernière réception V163, retour V162.
[Coordination · remise F07/F08](F07-F08/) · C8-TX-01 fermé, sans changement de version Web.

## Coordination active
Coordination générale (ChatGPT) reprend intégralement la coordination ; Codex est seul responsable de l'exécution technique. Claude passe en veille (quota épuisé) : préserver et intégrer ses contributions, aucune intervention concurrente. Les discussions Nour Al-Hidaya, Gouvernance et documentation, Vitrine institutionnelle et WAFIKRA conservent leurs périmètres et priorités existants ; vitrine et WAFIKRA restent différés sauf besoin direct, sans développement ou déploiement parallèle de WAT Connect. Voir [relève historique](RELEVE_CLAUDE.md).

## Sources de vérité existantes
- [Réceptions, paquets et retours arrière](../qualification/REPRISE.md)
- [Réserves R01–R07](../qualification/RESERVES.md)
- [Décisions réservées](../qualification/PRESIDENCE.md)
- [Finance](../qualification/FINANCE.md), [SYCEBNL](../qualification/SYCEBNL.md)
- [Gestion des archives](../qualification/espace-archives.py), [mesure locale C8](../qualification/campagnes/mesure-locale.json)
- [Instantané](etat.json). Les preuves priment sur l'instantané.

## Situation vérifiée le 1er janvier 2027
- Cloudflare API du compte ONG : wat-connect-staging V136, commit 70dddb9f36be21efc91e1b18cdaff7bcc8963f98, Worker 53ef8668-1071-449f-8596-ade152ae097c à 100 %, déploiement ae82abd4-80e6-4de0-bbe9-af543679edc3. Retour V135 0078d980-9c65-48aa-9506-fa980dcd208a. Réception [53066500505](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53066500505). Publication V134 et V135 également inscrite dans REPRISE et confirmée par historique Cloudflare.
- [PR #415](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/415) ouverte, brouillon, non fusionnée, branche codex/cycle18-service136, base codex/cycle18-devoirs136, tête 997be3b08114a04bb959029df6418bd8938ff9e8. Sept fichiers modifiés au total selon GitHub, dont service, harnais isolé, adaptateur Durable Object, client et tests. Les quatre workflows de cette tête ont réussi : 53071768984, 53071768995, 53071769008, 53071768991. Le job API exécute les tests learning-api-*.test.js et *.test.mjs. Le commentaire Cloudflare signale un aperçu de PR sur un autre Worker, non une publication wat-connect-staging ; aucune activation du service distant n'est déduite de cette CI. Raccordement effectif à l'interface et activation réservée non établis.
- Sauvegarde V134–V136 : chiffrement AES-256, déchiffrement et contrôle SHA-256 réussis selon la transmission présidentielle et le rapport Claude. Archive, empreinte intégrale et conservation sur deux supports distincts non contrôlées indépendamment par Coordination générale ; ne pas reconstruire sans nécessité, confirmer la garde hors dépôt et sans secret.
- R05-T : désignation du témoin et acceptation consignées dans PRESIDENCE.md le 31/12 ; acte signé hors dépôt, PV et preuves externes d'isolement/rétention en attente. Ne pas assimiler la purge locale à une purge externe.

## Directive technique de reprise — Codex
1. Reprendre la PR #415 à sa tête vérifiée, sans recommencer les tests acquis. Examiner les interfaces du service, client et adaptateur durable déjà déposés ; corriger seulement les écarts d'intégration, notamment perte réseau, reprise idempotente, isolation par groupe, refus après révocation de mandat et identité/attestation vérifiées côté serveur. Préserver le parcours V136 de démonstration. Raccorder et qualifier les composants utilisables sur données fictives en environnement isolé. Préparer et publier en staging les lots Web qualifiés autorisés à partir de V137, sans activer le Durable Object ni créer/activer de liaison distante réservée. Aucun en-tête de test ne doit devenir une identité de confiance. Soumettre la décision distincte avant activation (périmètre, isolation, accès, rétention, coût nul et retour arrière).
2. En parallèle des blocages institutionnels : achever R01/R02 (persistance, mandats de confiance, App Check, justificatifs, observations), R03 (notes SN, comptes mixtes, rapprochements, cessions, règlements, dossier professionnel, e-MCF préparatoire), R05 (originaux et visas des campagnes, circuits Ramadan/Tabaski, preuves externes C8 et PV), R06 (remise/correction/publication/restitution isolées sous mandat, neuf leçons et 44 questions hors diffusion jusqu'au visa), R07 (quinze espaces et circuits métier), R04 (garde, signature et attestation native, APK consolidé seulement si utile).
3. Préserver les versions, APK V109 de recette et pilote V119, archives, preuves et clés sous garde privée. Confirmer les deux supports de la sauvegarde V134–V136 sans transmettre de secret. Économiser disque et quota ; pas de reconstruction ni contrôle répétitif. Maintenir les dossiers de décision avec actions exactes, responsables et critères de levée.
4. Déployer chaque lot indépendant suffisamment qualifié uniquement sur wat-connect-staging selon la procédure protégée existante. Confirmer version servie, réception et retour arrière. Pas de fusion, pas de production, pas de modification des données réelles, habilitations ou règles Firebase, pas de transaction réelle, clôture effective, facturation officielle ou facturation payante. Coût strict 0 FCFA. Aucune activation distante du Durable Object sans décision distincte de la Présidence.
5. Après chaque lot significatif et avant interruption : mettre à jour REPRISE.md, RESERVES.md, PRESIDENCE.md lorsque pertinent et etat.json sur preuves ; consigner tête de PR et prochaine action précise. Ne jamais modifier publication/ordre ou publication/** pour une simple actualisation documentaire. Ne pas confondre CI, aperçu de PR, publication staging et exploitation institutionnelle.

## Registre des relais
- 2026-12-31 : initialisation documentaire ChatGPT ; V133 dernière réception alors inscrite, V134 qualifiée puis publiée. Relève Claude autorisée pendant indisponibilité des discussions.
- 2027-01-01 : retour Coordination générale et Codex sur directive présidentielle ; V136 confirmée, PR #415 qualifiée en CI et conservée en brouillon. Claude en veille. Aucune modification applicative ni activation par Coordination générale.
## Reprise Codex après V136

Lire etat.json en priorité. L’API Cloudflare confirme 100 % sur la révision 53ef8668-1071-449f-8596-ade152ae097c du Worker staging. Lecture HTTP publique depuis le poste Cloud refusée par le proxy. Les paquets V134 à V136 ont été contrôlés contre les empreintes des registres et sauvegardés ensemble. Archive d89b9affe05c6fc538dc5972f73bc48548cf0e6d.

PR 415, 997be3b08114a04bb959029df6418bd8938ff9e8. Sept objets Git comparés à la PR. [Journal CI](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53071768995) sous Node 24, 158 réussites dont quatre devoirs, zéro ignoré. Adaptateur testé sur stockage substitué. La preuve ne couvre pas une instance hébergée. Le projet d’inventaire SMT local a été préservé séparément de la V135 publiée.

## Relève V137

Réception 53074331408 et Cloudflare confirmés à 100 %. Web seul, dossier SMT accessible sous habilitation. Service Nour local uniquement. Pour la suite voir [le dossier de décision](../qualification/ACTIVATION-NOUR.md). Le 403 du terminal concerne le proxy de lecture publique. Le connecteur Codex et la publication GitHub Actions ont fonctionné. Ne pas renouveler de secret pour ce motif.

[Archive chiffrée V137](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/tree/fffa9d7e71f880b68daa89f4a8a900a7dcf416c3) · paquet et sources, preuves et décision. [Archive complémentaire V134–V136](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/tree/d89b9affe05c6fc538dc5972f73bc48548cf0e6d). Les copies de travail redondantes ont été retirées après contrôle Git et empreintes. Les supports privés restent sous garde de la Présidence.

### V138 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53077652609)

PR #417 · 6f39183cdb3d35ecfd41d78aa591678653a959fe · Worker d306d20c-f452-4bf4-a072-2700ffe63d4d · retour e1145f7e-a67b-48db-aa91-4f1d10b35204. Sondes 401/404. R06 · Reprise manuelle chiffrée des consignes sur navigateur de confiance, conservation logique de 24 h. Lecteur de mandats préparé côté source uniquement. Aucune activation distante.

Suite — Ventilation SN. NH-DO-01 reste conditionné au forfait, aux attestations, aux limites et à la décision.
Sauvegarde chiffrée V138 · 713b2a20870151ff5ec80042147af2acafdfd14c

### V139 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53099801990)

PR #418 · ab5a3de30eec008ed1c095f83798bee1baa38a76 · Worker 57bc4495-ba4b-4255-9b63-f699252401ff · retour d306d20c-f452-4bf4-a072-2700ffe63d4d. Sondes 401/404. R03 · Ventilation signée des comptes mixtes SN y compris soldes nuls, références et plafonds, état de travail seulement. Validation des imputations et du régime réservée.

Suite — R06 · Qualifier les plafonds NH-DO-01 et l’arrêt à échéance hors ligne.
Sauvegarde chiffrée V139 · 1c448da46d3d53d84863df02b3bdbe55ae1de3e5

### R06 · NH-DO-01 après V139

[PR 419](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/419) · Limites atomiques qualifiées sous workerd SQLite local. Aucun namespace distant. Avant décision, réunir preuve Workers Free, quotas, rétention et identité avec App Check. Voir qualification/ACTIVATION-NOUR.md. R05-T · témoin désigné, constat externe restant.

### V140 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53101201495)

PR #420 · 958b1249ff63e54e660f700c11a2d74f480db860 · Worker 1a3a928a-fcff-465f-81e1-ffcec66b812f · retour 57bc4495-ba4b-4255-9b63-f699252401ff. Sondes 401/404. R05 et R07 · Bilan par lot, quantités reconstituées au constat, réserves par motif, suivi des retours et réemploi des pièces. Aucune transaction.

Suite — Annexes SN et rapprochement avec le journal. R06 lecteur privé en PR 421, sans activation.
Sauvegarde chiffrée V140 · 310c6575819b98103504e0cbfa6f43a8ebee6090

### V141 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53101571324)

PR #422 · ea2cc65dce9323a15ea698c7e409ac07ce145711 · Worker 592bc211-5d47-40a0-b07f-a2d43efc260f · retour 1a3a928a-fcff-465f-81e1-ffcec66b812f. Sondes 401/404. R03 · Annexes de travail SN sur soldes présentés, rapprochement des lignes ventilées par compte et mouvements de fonds par projet. Impressions et CSV disponibles. Les mouvements de comptes mixtes restent à attribuer. Aucun visa de conformité.

Suite — R05 · relier les affectations de terrain aux lots. R03 · pièces des cessions et règlements des tiers. R06 · prérequis d’attestation sur comptes fictifs et décision distincte.

Base Web codex/annexe141. Conserver séparément codex/nour-registre140 (PR 421, 6e82f7d1056c67fff4587963dec6158e98310409). Aucun déploiement du candidat serveur. Dossier témoin et prévol Android dans qualification. Les confirmations de deux supports s’arrêtent à V137.
Sauvegarde chiffrée V141 · 15b9c29db9afa98d3c920eb55083faaec1e22cda

### V142 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53102705827)

PR #423 · de09d0efeefb24fea1cd54c3a3e144ea81148d08 · Worker 46743498-131f-445d-8454-7f6a232b0e68 · retour 592bc211-5d47-40a0-b07f-a2d43efc260f. Sondes 401/404. R05 et R07 · Planification des bénévoles confirmés par lot et activité, lien daté sans copie du nom et contrôle séparé de la présence. Aucun mouvement de stock.

Suite — R03 · Justifier les cessions et les règlements des tiers.
Sauvegarde chiffrée V142 · d7869b9325dea853e7cb539deb4d79d5bb451c1b

### V143 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53102946786)

PR #424 · de46699a31b6c5010f9c25faf54cce553a428ff2 · Worker e85388e3-f612-49c2-a2e2-175eda65ab73 · retour 46743498-131f-445d-8454-7f6a232b0e68. Sondes 401/404. R03 · Lien de cession à la recette validée et imputée avec empreinte unique. Consultation du règlement depuis l’échéance lettrée, vérification de copie locale.

Suite — R06 · Révisions de consignes. R01 · Suivi des observations par révision.
Sauvegarde chiffrée V143 · 632a020c4049f1e251d87a82a2e405f4b9d0a2cc

### V144 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53103137080)

PR #425 · 545a5ed4ce34a6c5f23eea642ac0c776aa99e365 · Worker cc4e627e-c6d9-4dff-ad86-0e02c84aa5f0 · retour e85388e3-f612-49c2-a2e2-175eda65ab73. Sondes 401/404. R06 · Modification locale chiffrée des consignes avec protection contre les révisions concurrentes. Conversion explicite préparée uniquement hors ligne. Pas de Durable Object lié.

Suite — R05 · Relier responsables terrain et suivi des écarts aux lots. R03 · Paiements fractionnés de cessions. R01 · Raccorder la consultation des observations au stockage de recette autorisé.
Sauvegarde chiffrée V144 · 54653ab318f299ca5c924556c385bdd0cba1f7a6

### V145 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53104485645)

PR #426 · 0ba8d6f3f1fdc2c1e3b91d6690c77ba7e0b4a373 · Worker e71df965-3a34-498d-a876-fb91984d6b55 · retour cc4e627e-c6d9-4dff-ad86-0e02c84aa5f0. Sondes 401/404. R05 et R07 · Constat terrain des lots avec rapprochement des présences, retours et écarts. Export sans noms et synthèse des constats.

Suite — R03 · Règlements fractionnés, réponses aux observations en recette locale.
Sauvegarde chiffrée V145 · 31c650eb8612078ef9737d86c81e15ecb52ad23a

### V146 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53104644342)

PR #427 · 9513819aa674a587451b946a1e27787e33ed155f · Worker 591a162f-7d3f-4b4a-9ee0-3cb2f1c86669 · retour e71df965-3a34-498d-a876-fb91984d6b55. Sondes 401/404. R03 · Paiements fractionnés des cessions et suivi du reliquat. R01 et R02 · Réponses et levée des observations uniquement sur registre local.

Suite — R06 · Relecture des versions de consignes chiffrées.
Sauvegarde chiffrée V146 · 17bb37771b7c9160b069e406e13c09349c8fe42e

### Reprise Codex après la préparation V148 par Claude
Coordination générale du PROJET WAT Connect. [PR 429](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/429) · codex/suivi148 · 363e2f56b0e702b9946ce06483f6e7547a42935c. [Manifeste, 20 empreintes concordantes](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53133284823) puis [publication protégée, 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53133350912). Worker 7010ab40-c3f6-4640-81b2-f61601218f95. Retour V147 074b7f9d-7910-48af-bfdf-8aad3c268a1a. Suite R05, joindre les preuves de régularisation sans créer de droits. Aucune activation distante réservée.
Sauvegarde groupée V147–V148 · 0542136e3c295c187934377588c6ede7af2a560c · deux paquets Web, sources, références de publication et dossiers. La conservation physique sur deux supports à partir de V138 reste à confirmer.

### V149 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53134785326)

PR #430 · 3244909069c21bbe107edec154e0ee869259f8f4 · Worker 664b556a-b065-4ec1-9d26-7aec515caea2 · retour 7010ab40-c3f6-4640-81b2-f61601218f95. Sondes 401/404. R03 · Sorties de biens et créances de cession dans les livres de travail, sans écriture de banque supplémentaire.

Suite — R05 · Relier les réponses des campagnes aux pièces justificatives.
Sauvegarde chiffrée V149 · 5ffa79eae8a1f93f3e1c126dd3986e0e2450873c

### V150 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53135103261)

PR #431 · 56a9889debc19e6f70d565cd0cda933ef78de2ad · Worker 67dd678d-7793-461b-bb43-1634fcdaeac7 · retour 664b556a-b065-4ec1-9d26-7aec515caea2. Sondes 401/404. R05 et R07 · Historique des réponses, déclaration de clôture et rattachement des empreintes par lot. Mandat terrain et décision indépendante à confirmer.

Suite — R06 · Préparer la reprise privée des copies et des corrections sous mandat, sans activation distante.
Sauvegarde chiffrée V150 · 4d1e2f4437af72d82396a6a695cf0af8bec72ad0

### V151 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53135547399)

PR #432 · dee6b22813c5ef0fee5f1c4d2b2e6e02414787de · Worker 7143cfab-72cd-43a4-a626-5e63bc1b3124 · retour 67dd678d-7793-461b-bb43-1634fcdaeac7. Sondes 401/404. R06 · Code publié, reprise des copies et corrections qualifiée en navigateur isolé. Remises distantes fermées. R01 et R02 · file de corrections locale b0a605e.

Suite — R05 · Rapprocher les responsabilités terrain des mandats vérifiés et des décisions de régularisation. R03 · Soldes individuels et encaissements interexercices. R06 · Nettoyage des brouillons expirés hors contexte.
Sauvegarde chiffrée V151 · b684412cac9ed7f5904841c858eefa1465ff9b27

### V152 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53136857364)

PR #433 · f6513c41173355963a73432d9082e0d0dcb3ba26 · Worker bfa2aace-6229-4c56-b894-48c2cdf942e8 · retour 7143cfab-72cd-43a4-a626-5e63bc1b3124. Sondes 401/404. R05 · Avis distinct par réponse et preuve. Contrôle des mandats préparé côté privé, aucun visa.

Suite — R03 · Suivi individuel des règlements interexercices.
Sauvegarde chiffrée V152 · 1d936e625ee7c152d47e6bf3148880df3acd4dae

### V153 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53137035774)

PR #434 · 66fae075b7beabea4925e2e23bdfc5b1861a68e7 · Worker feed4ec5-5d07-48fc-a505-6f0c74f06f5a · retour bfa2aace-6229-4c56-b894-48c2cdf942e8. Sondes 401/404. R03 · Soldes par tiers, projet et compte, reprises des règlements et pièces interexercices.

Suite — R06 · Nettoyage sélectif des brouillons échus.
Sauvegarde chiffrée V153 · e4a916b05cfb3e4fee51dd4f8ff36b0b986f13be

### V154 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53137376674)

PR #435 · 146255fa7420171689b6e066907dc87f4f98d5ec · Worker b3265b26-ac30-4a59-ae27-b27ae1e0b00b · retour feed4ec5-5d07-48fc-a505-6f0c74f06f5a. Sondes 401/404. R06 · Nettoyage sélectif par titulaire et rôle, sans effacer les envois. R01 et R02 · poste de contrôle raccordé uniquement en recette isolée, 082c2e7.

Suite — V155 · R05 et R07, rapprocher les références de décision des actes et des derniers constats. R01 · liaison de session sous mandat. Conserver NH-DO-01 et C8-TX-01 fermés.
Sauvegarde chiffrée V154 · 5b57a72dacf0d9685c612b47aa8eaa74ae7f40a2

### V155 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53138531752)

PR #436 · fc66e02ebfe6320d6bc08083510720acc90d994e · Worker 106f9c51-9e73-4cd1-9a84-f2f41298d11e · retour b3265b26-ac30-4a59-ae27-b27ae1e0b00b. Sondes 401/404. R05 et R07 · Derniers avis et demande de vérification par lot. Aucun visa automatique. R01 et R02 · session156 privée conservée au commit 5ce8eef.

Suite — R03 et R06 · Rapprochement des comptes collectifs et reprise pédagogique.
Sauvegarde chiffrée V155 · 786e0ad2f18edc0059478f28435a5eda5c103065

### V156 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53168731499)

PR #437 · 47436f3456d47717c3751cdf4d6d8cab70b52bd4 · Worker 5ba77fa2-0e09-40a8-ae5f-5b69c63d09e7 · retour 106f9c51-9e73-4cd1-9a84-f2f41298d11e. Sondes 401/404. R03 et R06 · Rapprochements exportables des comptes collectifs et reprise du calendrier des cours manqués. Port financier de recette sans route distante. Bilan destiné à la Coordination générale dans continuite/BILAN_COORDINATION_V156.md.

Suite — R05 · rattachement des actes par opération sous mandat. R03 · justificatifs des écarts et annexes. R06 · mandats Parrain et Marraine. NH-DO-01 et C8-TX-01 restent fermés.
Sauvegarde chiffrée V156 · 6a8b79cac8b2a69806885e5d474b405e622b07f2

### V157 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53169940100)

PR #438 · ec1eecd82c17deb48004cb71ead2bdcef86072c4 · Worker e266a527-cdd1-4ce2-bd32-33f5980e1109 · retour 5ba77fa2-0e09-40a8-ae5f-5b69c63d09e7. Sondes 401/404. R05 et R03 · Dossiers de campagne reliés aux pièces du journal, écarts et rubriques SN. R01 et R02 · raccord local d796f7b.

Suite — R06 · accompagnement sous mandat, sans divulgation des remises. R03 · justification des soldes SMT et SN. NH-DO-01 et C8-TX-01 fermés.
Sauvegarde chiffrée V157 · 0a3e6851da78c9c776a984ae669906e773f37901
R06 · complément de recette privée après V157, voir BILAN_COORDINATION_V157.md.

### V158 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53171179041)

PR #439 · 88f290a8284acf28f9938d72c89939e5b5941931 · Worker 39a2875a-935c-4aa5-af26-3a54972925d7 · retour e266a527-cdd1-4ce2-bd32-33f5980e1109. Sondes 401/404. R03 R05 R07 · Pièces des soldes et originaux des lots. R01 R02 R06 · raccordements privés e50fd63 et cc178a9.

Suite — R03 · reports justifiés entre exercices. R05 · constat externe. R06 · sources approuvées et quotas. R01 R02 · décision de conservation et hôte attesté. NH-DO-01 et C8-TX-01 fermés.
Sauvegarde chiffrée V158 · abe1d202ca57a2a612261c490df6add72ab5e929

### V159 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53205662629)

PR #440 · 0d3daabf677c2d236ee1b3db503545a277427297 · Worker de1d114f-b6d8-4db5-87a7-0f59060c640f · retour 39a2875a-935c-4aa5-af26-3a54972925d7. Sondes 401/404. R03 R05 R07 · Reports justifiés et bilans de lot recalculés. R01 R02 R06 · lecteur privé 9fa4fd4.

Suite — Reports antérieurs à N−1, rapprochement des décisions et constat externe. Hôte de confiance et attestations à établir. NH-DO-01 et C8-TX-01 fermés.
Sauvegarde chiffrée V159 · 7616975b780def7d4b2be0b5fc533f3ae8356623

### V160 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53236540640)

PR #441 · 322c14c00e8982e8c636d4051dc2a9c4c6e50542 · Worker 345cece6-6c1d-4e01-bbc4-309e8200050c · retour de1d114f-b6d8-4db5-87a7-0f59060c640f. Sondes 401/404. R03 R05 R07 · Historique des exercices, résultat et campagnes consolidées. R01 R02 R06 · préparatifs privés 33b8e6b.

Suite — Poursuivre le lien entre décisions de régularisation et opérations, puis les contrôles des états sous visa professionnel. NH-DO-01 et C8-TX-01 fermés.
Sauvegarde chiffrée V160 · 8be88a0ac7bb31513e1df6a1d3d2b440756c2cc2

### V161 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53237852986)

PR #442 · fc1a63543288dc80f52155f62cee56218d3b3328 · Worker c1e81773-6fb4-41e5-b443-42a182ec73da · retour 345cece6-6c1d-4e01-bbc4-309e8200050c. Sondes 401/404. R03, R05/R07 · Dépenses par lot, avis à examiner, export annuel SMT/SN. R01/R02 et R06 · protections de fin de lecture en recette privée.

Suite — Relier les écarts aux réponses du contrôle indépendant sous mandat. NH-DO-01 et C8-TX-01 fermés.
Sauvegarde chiffrée V161 · 5cff3eb2c3467deef63dd06c6b8a18a6919135ec

### V162 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53239451436)

PR #443 · 18241753be70f982646695afbccce15db033df7e · Worker 0f0b3d56-ee37-49f6-b0f0-e2697bd7a3f1 · retour c1e81773-6fb4-41e5-b443-42a182ec73da. Sondes 401/404. R03/R05/R07 · fiche de révision et circuit quantitatif par lot. Poste SQLite, calendrier et préparation Android privés.

Suite — Poursuivre les chaînes documentaires et la qualification des sources approuvées. Aucun accès distant NH-DO-01 ou C8-TX-01.
Sauvegarde chiffrée V162 · 987a85a5f58cd008f78f2ad211f98c40a25ead88

### V163 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53240124557)

PR #444 · aba60cb19d3e90b30bca80deaac19b3aa306bfae · Worker 5aa2c10a-0a0c-43b1-94ac-9c40de293c13 · retour 0f0b3d56-ee37-49f6-b0f0-e2697bd7a3f1. Sondes 401/404. R06 · reprise explicite des files privées. R03 · lignes des avoirs rapprochées. R04 et R05 · trousses de vérification hors Cloud.

Suite — Rapprocher les remboursements du journal et rattacher les actes aux versions des originaux sous mandat. NH-DO-01 et C8-TX-01 fermés.
Sauvegarde chiffrée V163 · 4e691b117bbdf68d43b8736c6be993ae3cff083c
