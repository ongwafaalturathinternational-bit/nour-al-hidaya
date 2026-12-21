# Cycle 4 · WAT Connect · 21 décembre 2026

## Référence de reprise

La V39 Web correspond à #314, commit e4befd93f583ec551fc1ffe41efab5ea60d4ee2d, archive 17388554503. Cloudflare a servi la version 582300d1-0c55-433e-bcf2-f7342554cddb à 100 % sur wat-connect-staging. Déploiement fcb3cac5-4e48-4e59-b77e-0cda615999cd. V38 conservée sous 37685013-a5a7-4c9f-82da-56dc59279480. Révision lue dans Chrome, 31 modules serveur inchangés. Aucun service distant de campagne activé.

## Recette V40

1. NH-29. Sur la page Nour Al-Hidaya, ouvrir l'inscription. Remplir en parallèle les champs d'inscription et de connexion avec des valeurs fictives. Vérifier les onze champs après EN, AR, FR, AR, EN puis FR et l'effacement à l'annulation. Les contrôles HTML sont repris pendant le seul rendu synchrone de la langue. Aucun brouillon de mot de passe. Recette dans scripts/recette-nour-registre.py. Compléter sur Samsung A12 physique.
2. Hors connexion. Le paquet utilise les SDK locaux vérifiés et un nom de cache calculé à partir de son contenu, acquis de #217. Le navigateur revalide les ressources statiques en ligne. Le code rejette les copies opaques et vérifie les empreintes des pages Administration et Club du paquet avant mise en cache et à la relecture. Au premier lancement en ligne, attendre l'installation avant de tester la coupure. Vérifier que le registre et les saisies restent disponibles. Les mises à jour attendent la fermeture des onglets ou le signal explicite du seul client après sauvegarde. Aucun bouton d'activation forcée ajouté.
3. Campagnes. La fabrique preparePrivateCampaignService impose le vérificateur Auth et App Check de staging. Elle relit le profil actif, le projet, le programme, la fenêtre de validité et les opérations autorisées dans la transaction. Le contrat readMandate est injecté et doit utiliser le lecteur de la transaction. Les horodatages sont exprimés en millisecondes UTC, la borne de fin est exclusive. Aucune collection de mandats créée à distance. Les essais contrôlent le rejet d'une opération non permise, du changement de programme, de l'expiration et de la suspension, y compris en rejeu. Les deux registres restent verrouillés sur émulateur.
4. Avant raccordement distant, faire valider la correspondance des mandats et la source d'originaux privés. Qualifier un adaptateur transactionnel dédié, la révocation, les limites gratuites et la réversibilité dans un environnement isolé. La V40 Web ne déploie ni service privé ni liaison ni drapeau. Toute activation distante exige une décision séparée.

## Inventaire des 125 branches divergentes

Référence de comparaison V39. Un chemin témoin du recensement du 20 décembre est examiné par PR. Les ajouts correspondent aux lignes distinctes du diff GitHub de ce chemin, après suppression des espaces aux extrémités, de 18 à 600 caractères. Une correspondance de texte peut se situer ailleurs dans le fichier. La colonne de résultat ne qualifie ni la totalité de la PR ni la disponibilité de la fonction. L'identité repose sur l'identifiant Git du fichier, parfois abrégé dans le diff. Les absences de preuve restent ouvertes.

- Ajouts retrouvés — 35
- Partiel — 33
- À réexaminer — 23
- Fichier différent — 7
- Non conclu — 21
- Identique — 6

### Décisions de reprise

- Conserver le code présent de #252 (contrôle des totaux de clôture), #253 (originaux au moment de l'archivage) et #186 (invitation et événement). Les témoins #32 et #39 sont documentaires et #22 porte sur la configuration. Ne pas recopier ces fichiers.
- Reprendre les essais de #149, #150 et #217 pour la V40. Garder les contrôles de #240 sur le contexte attesté et de #214, #218, #223 et #234 sur les mouvements. Conserver le code consolidé. Rejouer les scénarios métier avant toute activation.
- Priorité suivante pour Nour et les présences — #104 à #111, #156, #183, #195, #200 et #212. Comparer la reprise des files, les accusés et les lectures concurrentes avec les scénarios existants. Tester aussi #249 (candidature après perte d'accusé) et #246 (consentement aux rappels).
- Tenir les travaux de comptes, droits, clôture et règles hors du déploiement. Pour #291 et #299, conserver les procédures de signature et de revue, écarter les anciens binaires. Aucun transfert automatique d'anciennes maquettes.

| PR | Objet | Témoin | Lignes retrouvées | Résultat |
|---|---|---|---|---|
| [#299](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/299) | Préparer la consultation mobile isolée du candidat #298 | Paquet de revue isolé #298 | — | Non conclu |
| [#291](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/291) | Android • Canal pilote stable à signer hors CI | Signature hors CI, ancienne base | — | Non conclu |
| [#253](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/253) | Courrier et GED · vérifier l’original au moment de l’archivage | scripts/governance-correspondence-data.mjs | 10/10 | Identique |
| [#252](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/252) | Finance · revérifier les totaux du registre dans la transaction de clôture | lib/finance-closure.mjs | 3/3 | Identique |
| [#249](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/249) | Club Khuddam · retrouver une candidature après perte d’accusé | club-khuddam-inscription.html | 20/22 | Partiel |
| [#247](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/247) | Finance · limiter le moteur de clôture à l’émulateur local | workers/finance-api/src/closure-firestore.mjs | 8/8 | Ajouts retrouvés |
| [#246](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/246) | Agenda · revérifier le consentement avant la remise et qualifier les reports | lib/wat-reminders.mjs | 15/15 | Ajouts retrouvés |
| [#240](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/240) | Comptes staging · vérifier la session et l’attestation applicative | workers/staff-api/src/verified-context.mjs | 24/25 | Partiel |
| [#234](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/234) | Terrain · refuser un visa dont le périmètre a changé | workers/field-api/src/distribution-register.mjs | 2/2 | Ajouts retrouvés |
| [#228](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/228) | Comptes P0 · reprendre une création après perte d’accusé | workers/staff-api/src/provisioning.mjs | 28/28 | Ajouts retrouvés |
| [#226](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/226) | Secrétariat · vérifier l’autorisation de décision dans le tableau | workers/governance-api/src/meeting-firestore.mjs | 42/43 | Partiel |
| [#225](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/225) | Comptes P0 · expirer et réémettre les remises confidentielles | workers/staff-api/src/provisioning.mjs | 20/24 | Partiel |
| [#223](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/223) | Terrain · rapprocher les mouvements de stock à la révision du projet | workers/field-api/src/distribution-register.mjs | 42/44 | Partiel |
| [#222](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/222) | Comptes P0 · préparer la remise confidentielle et le reçu d’invitation | workers/staff-api/src/provisioning.mjs | 42/51 | Partiel |
| [#221](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/221) | Comptes P0 · conserver les droits hors périmètre et suspendre l’accès d’équipe seul | workers/staff-api/src/provisioning.mjs | 24/24 | Ajouts retrouvés |
| [#218](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/218) | Terrain · rapprocher un retour de stock documenté (F27-06) | workers/field-api/src/distribution-register.mjs | 45/55 | Partiel |
| [#217](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/217) | Recette L1 : versionner le cache à partir du contenu du paquet | scripts/check-web-precache.mjs | 19/19 | Ajouts retrouvés |
| [#216](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/216) | P0 Comptes équipe : qualifier le cycle de provisionnement local | .github/workflows/firestore-rules.yml | 3/3 | Ajouts retrouvés |
| [#214](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/214) | Terrain : qualifier le débit de stock et le reçu de distribution | workers/field-api/src/distribution-register.mjs | 36/42 | Partiel |
| [#213](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/213) | Finance : comparer les décomptes incrémentaux au registre | workers/finance-api/src/rebuild-firestore.mjs | 6/7 | Partiel |
| [#212](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/212) | Nour : préparer une inscription assistée sans compte du bénéficiaire | workers/learning-api/src/firestore-rest.js | 29/30 | Partiel |
| [#207](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/207) | Finance : restituer les écarts par support, période et révision | workers/finance-api/src/rebuild-firestore.mjs | 21/26 | Partiel |
| [#204](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/204) | Hors ligne : préserver les écritures en mémoire à la déconnexion | .github/workflows/cloudflare-staging-preview.yml | 1/1 | Ajouts retrouvés |
| [#203](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/203) | Finance : rapprocher les agrégats d’un portefeuille et d’une banque | tests/finance-monetary-projections.test.mjs | 52/52 | Ajouts retrouvés |
| [#200](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/200) | Présences : préserver la saisie pendant la confirmation | activites.html | 33/33 | Ajouts retrouvés |
| [#196](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/196) | Finance : isoler le mode recette dès le formulaire | docs/RECETTE-STAGING-WAT-V11.md | 1/1 | Ajouts retrouvés |
| [#195](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/195) | Présences : écarter les lectures concurrentes obsolètes | activites.html | 16/17 | Partiel |
| [#194](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/194) | Secrétariat : séparer le suivi des décisions du PV signé | docs/RECETTE-STAGING-WAT-V11.md | 1/1 | Ajouts retrouvés |
| [#191](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/191) | Secrétariat : raccorder les PV aux pièces contrôlées | docs/RECETTE-STAGING-WAT-V11.md | 2/2 | Ajouts retrouvés |
| [#188](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/188) | Secrétariat : lier procès-verbaux, pièces et signatures versionnées | .github/workflows/firestore-rules.yml | 1/1 | Ajouts retrouvés |
| [#186](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/186) | Agenda : lire l’invitation et l’événement ensemble | lib/wat-calendar.mjs | 6/6 | Identique |
| [#183](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/183) | Nour : rapprocher un reçu de son inscription assistée | workers/learning-api/src/registration-service.js | 8/11 | Partiel |
| [#178](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/178) | Club Khuddam : traiter un ancien état de candidature inconnu | club-khuddam-espace.html | 8/8 | Ajouts retrouvés |
| [#172](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/172) | Club Khuddam : isoler les actions de vérification par session | club-khuddam-espace.html | 9/10 | Partiel |
| [#157](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/157) | Valider le correctif Antigravity des observations financières | firestore.rules | 3/3 | Ajouts retrouvés |
| [#156](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/156) | Préserver les files Nour en cas de lecture locale impossible | nour-al-hidaya.html | 18/24 | Partiel |
| [#155](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/155) | Coordination — Lot 006 : couvrir tous les nouveaux tests dans la CI | .github/workflows/firestore-rules.yml | 2/2 | Ajouts retrouvés |
| [#154](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/154) | Coordination — Lot 002 : rétablir les contrôles de construction web et Android | scripts/check-web-precache.mjs | 49/52 | Partiel |
| [#150](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/150) | OpenCode lot 002 — Sécuriser le cache et le fonctionnement hors connexion | sw.js | 203/218 | Partiel |
| [#149](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/149) | OpenCode lot 001 — Renforcer les tests de sécurité du service worker | tests/service-worker-regression.test.mjs | 448/476 | Partiel |
| [#127](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/127) | Finance — rendre le module accessible aux contrôleurs habilités | index.html | — | Fichier différent |
| [#121](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/121) | Finance — ignorer les erreurs tardives après un changement de compte | finance.html | 0/1 | À réexaminer |
| [#120](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/120) | Finance — isoler les chargements lors d’un changement de compte | finance.html | 1/1 | Ajouts retrouvés |
| [#119](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/119) | Finance — conserver les identifiants des documents Firestore | finance.html | — | Fichier différent |
| [#111](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/111) | Nour — couvrir la reconnexion pendant les lectures de synchronisation | tests/offline-sync.test.mjs | 20/20 | Ajouts retrouvés |
| [#110](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/110) | Nour — conserver la session d’origine lors de la reprise des files | nour-al-hidaya.html | 2/2 | Ajouts retrouvés |
| [#109](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/109) | Nour — démarrer les deux files de synchronisation indépendamment | nour-al-hidaya.html | 6/7 | Partiel |
| [#108](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/108) | Nour — reprendre la synchronisation après une lecture distante en échec | nour-al-hidaya.html | 2/4 | Partiel |
| [#107](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/107) | Nour — restaurer les résultats de quiz au redémarrage hors connexion | nour-al-hidaya.html | 7/7 | Ajouts retrouvés |
| [#106](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/106) | Nour — restaurer les devoirs en attente au redémarrage | nour-al-hidaya.html | 2/2 | Ajouts retrouvés |
| [#105](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/105) | Nour — afficher l’état d’envoi réel des devoirs | nour-al-hidaya.html | 5/10 | Partiel |
| [#104](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/104) | Nour — signaler les échecs de mise en file hors connexion | nour-al-hidaya.html | 4/8 | Partiel |
| [#103](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/103) | WAT — conserver le paquet de recette Cloudflare | .github/workflows/cloudflare-staging-preview.yml | 5/5 | Ajouts retrouvés |
| [#102](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/102) | WAT — vérifier le paquet Cloudflare sur les PR | .github/workflows/cloudflare-staging-preview.yml | 17/17 | Ajouts retrouvés |
| [#101](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/101) | WAT — vérifier Firebase staging avant la publication Cloudflare | .github/workflows/cloudflare-staging-preview.yml | 3/3 | Ajouts retrouvés |
| [#100](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/100) | WAT — lancer le build APK quand une ressource embarquée change | .github/workflows/android-apk.yml | 0/6 | À réexaminer |
| [#99](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/99) | WAT — mettre en cache Gradle pour le build APK staging | .github/workflows/android-apk.yml | 0/3 | À réexaminer |
| [#95](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/95) | Nour — tester les routes du bundle Wrangler compilé | .github/workflows/learning-api-tests.yml | — | Non conclu |
| [#94](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/94) | Nour — isoler le build du Worker API staging | .github/workflows/learning-api-tests.yml | — | Non conclu |
| [#93](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/93) | Nour — vérifier le rejeu après une réponse Firestore perdue | tests/learning-api-registration-service.test.js | 2/23 | Partiel |
| [#92](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/92) | Nour — refuser les valeurs Content-Length invalides | workers/learning-api/src/registration-request.js | 0/2 | À réexaminer |
| [#91](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/91) | Nour — renseigner le défi Bearer sur les réponses 401 | workers/learning-api/src/index.js | 0/1 | À réexaminer |
| [#90](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/90) | Nour — vérifier le jeton agent avant la transaction Firestore | workers/learning-api/src/registration-service.js | 0/8 | À réexaminer |
| [#89](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/89) | Nour — refuser les requêtes agent sans Bearer avant transaction | workers/learning-api/src/index.js | 0/3 | À réexaminer |
| [#88](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/88) | Nour — recette staging de la route agent | docs/CONFIGURATION-SERVEUR-NH1-STAGING.md | — | Non conclu |
| [#87](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/87) | Nour — raccorder la configuration staging de la route agent | workers/learning-api/src/index.js | 11/17 | Partiel |
| [#79](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/79) | Agenda — déclencher la CI sur le calendrier et les rappels | .github/workflows/firestore-rules.yml | 3/3 | Ajouts retrouvés |
| [#78](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/78) | Agenda — recette des reçus de rappel | docs/RECETTE-AGENDA-ET-RAPPELS.md | 0/8 | À réexaminer |
| [#77](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/77) | Agenda — distinguer le transport d’un reçu non confirmé | lib/wat-reminders.mjs | 1/2 | Partiel |
| [#76](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/76) | Agenda — refuser les rappels incomplets | lib/wat-reminders.mjs | 3/5 | Partiel |
| [#74](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/74) | WAT — préserver les identifiants du registre Activités et Présences | activites.html | 0/1 | À réexaminer |
| [#73](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/73) | WAT — préserver les identifiants du registre Projets | projets.html | — | Fichier différent |
| [#72](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/72) | WAT — préserver les identifiants du registre Programmes | programmes.html | — | Fichier différent |
| [#71](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/71) | Finance — partager le calcul des soldes de compte | finance.html | 1/1 | Ajouts retrouvés |
| [#70](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/70) | Finance — conserver les montants négatifs numériques dans les CSV | finance.html | 1/1 | Ajouts retrouvés |
| [#69](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/69) | Finance — refuser les rôles inconnus sans exception | Fichiers identiques à V32 et inchangés depuis | — | Non conclu |
| [#68](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/68) | WAT — vérifier Firebase staging avant publication Cloudflare | .github/workflows/cloudflare-staging-preview.yml | 2/5 | Partiel |
| [#66](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/66) | WAT — plan vérifié de consolidation des PR | docs/PLAN-CONSOLIDATION-WAT.md | — | Non conclu |
| [#65](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/65) | Nour — recette staging de la synchronisation hors connexion | docs/RECETTE-SYNCHRONISATION-NOUR.md | 4/16 | Partiel |
| [#62](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/62) | Nour — valider et tester le rejeu HTTP des inscriptions agent | WAT_CONNECT_PROGRESS.md | 4/4 | Ajouts retrouvés |
| [#61](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/61) | Nour — raccorder la route d’inscription agent en staging | WAT_CONNECT_PROGRESS.md | 5/5 | Ajouts retrouvés |
| [#60](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/60) | Nour — revérifier les droits après un conflit Firestore | WAT_CONNECT_PROGRESS.md | 2/2 | Ajouts retrouvés |
| [#59](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/59) | Nour — lier l’autorisation Firestore au commit d’inscription | WAT_CONNECT_PROGRESS.md | 2/2 | Ajouts retrouvés |
| [#58](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/58) | Nour — contrôler le parcours d’inscription par agent avant écriture | WAT_CONNECT_PROGRESS.md | 2/2 | Ajouts retrouvés |
| [#57](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/57) | Nour — écrire atomiquement l’inscription, son reçu et son journal | .github/workflows/learning-api-tests.yml | — | Non conclu |
| [#56](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/56) | Nour — distinguer la reprise technique d’une demande d’inscription | .github/workflows/learning-api-tests.yml | — | Non conclu |
| [#55](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/55) | Nour — borner le flux JSON des demandes d’inscription | .github/workflows/learning-api-tests.yml | — | Non conclu |
| [#54](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/54) | Nour — vérifier les périodes et les doublons dans le registre d’affectations | .github/workflows/learning-api-tests.yml | — | Non conclu |
| [#53](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/53) | Agenda — rapprocher les reçus sans renvoyer de rappel | WAT_CONNECT_PROGRESS.md | — | Fichier différent |
| [#52](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/52) | Agenda — distinguer acceptation et résultat incertain d’un rappel | WAT_CONNECT_PROGRESS.md | — | Fichier différent |
| [#51](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/51) | Agenda — vérifier la réservation concurrente sur Firestore Emulator | WAT_CONNECT_PROGRESS.md | — | Fichier différent |
| [#50](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/50) | Work — suivi distinct, coordination des PR et recette fonctionnelle | docs/ADDENDUM-ADMINISTRATION-WAT.md | — | Non conclu |
| [#49](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/49) | Agenda — réserver les rappels avec une transaction Firestore | WAT_CONNECT_PROGRESS.md | 0/1 | À réexaminer |
| [#48](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/48) | Agenda — contrôler la révision, l’audience et le consentement des rappels | WAT_CONNECT_PROGRESS.md | 0/1 | À réexaminer |
| [#47](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/47) | Agenda — générateur iCalendar local et confidentiel | WAT_CONNECT_PROGRESS.md | 0/2 | À réexaminer |
| [#46](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/46) | Annuaire et Club — protéger les saisies pendant les transitions de session | WAT_CONNECT_PROGRESS.md | 0/5 | À réexaminer |
| [#45](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/45) | Activités et Présences — protéger les saisies au changement de session | WAT_CONNECT_PROGRESS.md | 123/141 | Partiel |
| [#44](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/44) | Activités et Présences — protéger les soumissions et tracer la reprise | WAT_CONNECT_PROGRESS.md | 0/11 | À réexaminer |
| [#43](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/43) | Finance — rendre portables deux tests comptables | tests/finance-syntax.test.mjs | 2/2 | Ajouts retrouvés |
| [#42](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/42) | WAT — consolidation technique et reprise des formulaires métier | docs/CONSOLIDATION-TECHNIQUE-WAT.md | 26/26 | Ajouts retrouvés |
| [#41](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/41) | WAT — consolidation technique, diagnostic Cloudflare et recette | docs/CONSOLIDATION-WAT-RECETTE.md | — | Non conclu |
| [#40](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/40) | Club Khuddam — fiabiliser l’accès à la candidature vérifiée | club-khuddam-inscription.html | 6/7 | Partiel |
| [#39](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/39) | Firebase — fiabiliser la purge du cache à la déconnexion | docs/RECETTE-DECONNEXION-FIREBASE.md | 4/4 | Identique |
| [#36](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/36) | WAT — inventaire fonctionnel, recette et modèles administratifs | docs/INVENTAIRE-FONCTIONNEL-WAT.md | — | Non conclu |
| [#35](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/35) | Revue visuelle WAT — Lancement, Bienvenue et Vitrine | assets/identite/wafa-al-turath.png | — | Non conclu |
| [#34](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/34) | Refonte WAT — lancement, bienvenue et vitrine institutionnelle | docs/REFONTE-IDENTITE-WAT.md | — | Non conclu |
| [#33](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/33) | WAT Connect — accès clavier, connexion et parcours Club | club-khuddam-espace.html | 0/1 | À réexaminer |
| [#32](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/32) | Nour Al-Hidaya — connexion et inscription en français, anglais et arabe | docs/RECETTE-ACCES-NOUR-FR-EN-AR.md | 10/10 | Identique |
| [#31](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/31) | Coordination WAT — spécifications des 13 maquettes et recette | docs/COORDINATION-MAQUETTES-WAT.md | — | Non conclu |
| [#28](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/28) | Intégrer les identités graphiques officielles WAT Connect et Nour | WAT_CONNECT_PROGRESS.md | 0/35 | À réexaminer |
| [#27](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/27) | [Draft] Nour Al-Hidaya — accessibilité de la navigation | .github/workflows/firestore-rules.yml | 0/1 | À réexaminer |
| [#26](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/26) | [Draft] WAT Connect — cohérence des thèmes portail et PWA | .github/workflows/firestore-rules.yml | 0/2 | À réexaminer |
| [#25](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/25) | [Draft] Lot 8 — accessibilité clavier des tableaux mobiles | WAT_CONNECT_PROGRESS.md | 0/23 | À réexaminer |
| [#24](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/24) | [Draft] Lot 9 — harmoniser l’écran Finances avec l’identité WAT | .github/workflows/firestore-rules.yml | 0/2 | À réexaminer |
| [#23](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/23) | [Draft] Audit UI/UX comparatif WAT Connect | WAT_CONNECT_PROGRESS.md | 0/65 | À réexaminer |
| [#22](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/22) | [Draft] Nour Al-Hidaya — centralisation complète dans WAT Connect | .firebaserc | 2/2 | Identique |
| [#21](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/21) | [Draft] Sécuriser le provisionnement des comptes d'équipe WAT | .assetsignore | — | Non conclu |
| [#19](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/19) | Staging — préparer un Worker Cloudflare séparé pour WAT Connect | docs/CLOUDFLARE-WAT-CONNECT-STAGING.md | — | Non conclu |
| [#18](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/18) | Sécurité — faciliter la vérification des comptes WAT Connect | docs/STAGING-FIRESTORE-RULES.md | — | Non conclu |
| [#17](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/17) | Sécurité — réserver les accès d'équipe aux comptes vérifiés | firestore.rules | 2/4 | Partiel |
| [#16](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/16) | Staging — test automatisé des alias Firebase | .github/workflows/firestore-rules.yml | 0/1 | À réexaminer |
| [#15](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/15) | Staging — procédure sûre pour les règles Firestore | .firebaserc | 1/2 | Partiel |
| [#14](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/14) | Staging — tests et garde-fou d'initialisation Firebase | .github/workflows/firestore-rules.yml | 0/1 | À réexaminer |
| [#13](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/13) | Staging — séparation explicite des environnements Firebase | firebase-init.js | 14/19 | Partiel |
| [#12](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/12) | Lot 9 — Gestion financière sécurisée de WAT Connect | .assetsignore | — | Non conclu |
