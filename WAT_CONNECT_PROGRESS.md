# WAT Connect — rapport de progression

## Web #303 en recette et suite Nour

- Le Web de #303, SHA 59c4e8456084a126f26a21466727b9d0e4a8a0f7, est servi à 100 % sur wat-connect-staging depuis le déploiement bbd627db-3101-45c7-ba99-f2d5e7344954. Version Cloudflare 8d97b5ff-6584-4bc8-9301-52446177c780. Les 47 fichiers servis sont identiques au paquet GitHub Actions. Les onze routes privées contrôlées répondent 404. Le repli #302 est conservé comme version 5ef92ddf-8e2e-47d9-bd4e-55332a36b504. App Check reste en Surveillance. La recette dans un navigateur usuel doit encore confirmer l’émission d’un jeton.
- Les options WAT_ENABLE_NOUR_CONSENT_CAPTURE et WAT_ENABLE_NOUR_CONSENT_VERIFY permettent de préparer séparément la saisie d’une référence de justificatif et sa vérification indépendante. Le nom et le contact facultatif ne sont pas conservés dans le registre de consentement. Leur correspondance est assurée par une empreinte liée au groupe, à l’agent et à l’opération. Le bureau Nour transmet la preuve vérifiée au parcours d’inscription sans créer de compte.
- La saisie en attente d’une séance ou d’une présence peut être conservée explicitement dans IndexedDB sur le même appareil. Le contenu est chiffré avec une phrase de reprise distincte, lié au compte et restitué avec le même identifiant d’opération. Le reçu serveur permet le rejeu après interruption. La copie conservée n’est retirée qu’après confirmation serveur de cette opération. Les inscriptions, décisions et preuves de consentement ne sont pas mises en file.
- Ce lot reste séparé du Web #303 autorisé et n’est pas déployé. Prochains chantiers : accès autonome sans adresse fondé sur une récupération sûre, gestion des groupes, niveaux, enseignants et devoirs, intégration des circuits de distribution Ramadan/Tabaski. Le pilote Android permanent attend l’empreinte publique du certificat institutionnel, et la mesure CPU des routes privées sur Workers Free attend une révision d’activation autorisée.

## Nour — enseignements, présences, registre et doublons

- Le bureau Nour peut planifier une séance dans un groupe et marquer la présence d’un apprenant déjà admis. Les droits de gestion des séances et des présences restent distincts des droits d’admission. Le serveur vérifie le groupe, le programme, la structure, le site, la période et l’état de l’inscription. Il refuse les présences pour une séance future ou hors périmètre.
- La séance ou la présence, le reçu de synchronisation et l’audit sont écrits dans une seule transaction. Une inscription ne peut recevoir qu’une présence initiale par séance. Le rejeu du même identifiant restitue le reçu. Une rectification future devra suivre un circuit dédié plutôt que réécrire silencieusement le relevé.
- Une saisie d’enseignement ou de présence interrompue peut être retransmise automatiquement au retour du réseau tant que la fenêtre et la session restent ouvertes. La saisie en attente reste en mémoire et le navigateur avertit avant fermeture. Les inscriptions et décisions exigent une connexion. La file persistante sécurisée reste à terminer.
- Le registre Nour affiche et exporte une page de 40 références au plus par groupe, après vérification du droit et du périmètre. Aucun nom ni contact n’est retourné. Une clôture de doublon requiert le droit distinct, l’inscription active de référence et la même identité canonique, le même groupe et la même période. Elle conserve la trace des deux dossiers. Les rapprochements entre identités distinctes et les fusions de dossiers restent en attente.
- 177 tests ciblés réussis. Le scénario navigateur sur données simulées a couvert inscription, consultation, admission, séance et présence sur téléphone émulé et ordinateur, avec rejeu à la reconnexion et RTL. Le Worker privé et l’interface sont livrés en brouillon. Les nouvelles routes exigent une activation explicite et restent fermées sur le staging public #302. Les niveaux, les catalogues d’enseignements et le parcours de consentement autonome restent à raccorder.

## Staging privé, admissions Nour et préparatifs de campagne

- Le fichier wrangler.private.staging.json cible le Worker staging existant. Seules les routes /api/* entrent dans le script en priorité. Les trois routes institutionnelles réutilisent les vérificateurs de session, les mandats, les lecteurs de décisions et le stockage de brouillons existants. L’adaptateur REST plafonne à 32 lectures Firestore par transaction et écrit le brouillon avec son historique append-only. Le brouillon staging est limité à 64 Kio au niveau de la route. Les options de routes restent fermées par défaut. La compilation Wrangler à blanc ne mesure pas le CPU des invocations Workers Free.
- Le bureau admissions Nour réutilise les composants et logos WAT avec des libellés FR/EN/AR. Il est masqué sans option staging, compte vérifié et droits effectifs. Le client attache jeton Firebase et attestation App Check à des routes de même origine. Le Worker dispose de quatre options indépendantes pour l’inscription d’un bénéficiaire existant, l’inscription initiale assistée, la revue et la décision. Une preuve institutionnelle de consentement non expirée est lue dans le registre serveur. Elle lie par empreinte l’agent, le groupe, la personne et le contact facultatif à l’opération. Aucun droit d’écriture dans ce registre n’est fourni au service d’inscription.
- App Check initialise son fournisseur avant Auth et Firestore et réutilise l’instance pour la sonde. La tentative navigateur a atteint le véritable échange Firebase staging. Google a rejeté l’attestation en HTTP 403. La mesure existante reste en Surveillance, et aucun seuil ni règle Auth ou Firestore n’a été assoupli.
- Les fiches de projet réutilisables pour Ramadan et Tabaski distinguent activités prévues, réalisées et annulées, affichent la prochaine activité datée et conservent le lien vers les présences filtrées. Les métriques financières restent limitées aux registres déjà validés.
- Android reprend l’identifiant stable org.wafaalturath.watconnect.staging.pilote du [canal #291](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/291). La CI de PR conserve le Web. La préparation Android stable ne se lance que manuellement sur un SHA exact et produit un APK non signé, destiné à la signature institutionnelle hors CI. L’enregistrement Android se fera avec ce même identifiant et l’empreinte SHA-256 publique du certificat permanent. Aucun nouveau certificat ni application Firebase Android n’a été créé.
- Avant la bascule d’une révision explicitement autorisée, préparer deux identités de service staging aux permissions minimales, l’une pour la gouvernance, l’autre pour Nour. Affecter les droits aux seuls comptes fictifs et disposer d’une preuve de consentement vérifiée. Planifier une première lecture de la sonde avec une session existante, contrôler les rejets sans attestation, puis mesurer les invocations privées et leur marge CPU. La version statique publique #302 reste le repli immédiat. Aucun déploiement de ce lot.

## App Check Web staging — reprise de #303

- Le paquet staging inclut le SDK App Check et la clé publique du site reCAPTCHA Enterprise de l’application Web staging. Le démarrage active le fournisseur avant Auth et Firestore, avec renouvellement automatique sur l’origine canonique. La sonde réutilise cette instance. Production, émulateur, mode debug et application Android native restent exclus de ce fournisseur Web.
- L’inscription agent est limitée côté Worker à l’origine staging canonique, avec rejet d’un en-tête Origin tiers. La vérification du jeton et des habilitations côté serveur demeure obligatoire.
- 18 tests ciblés du démarrage et de la passerelle réussis. Paquet local contrôlé avec quatre SDK et six tests de précache. Le fournisseur reste en Surveillance. Les métriques du staging ne valideront ce changement qu’après publication de la révision autorisée et utilisation réelle du portail.
- Les trois HTTP 404 institutionnelles viennent de l’hébergement statique de #302. Le raccordement requiert un runtime privé identifiable, des secrets staging injectés hors dépôt et des limites d’exécution adaptées à Workers Free. Ne pas confondre une attestation obtenue par le navigateur avec l’autorisation d’accéder aux données privées.

## Nour — premières décisions d’admission et attestation du service

- Base GitHub `6f8ceb1fa90387227778383cdad31f4d881d17c9` (#302). Le staging reste sur ce candidat Web et la V2.5 est inchangée.
- Le service d’affectation peut consigner `learning.beneficiaries.create` et `learning.enrollments.decide` dans un périmètre précis. Il ne modifie pas `staffAccess`. Une requête reste soumise aux deux contrôles et à la vérification du compte actif.
- En recette locale, `POST /api/learning/registrations/:id/decision` peut accepter ou refuser une inscription créée avec une trace canonique. Vérification du périmètre et du droit de décision, reviewer distinct de l’agent d’inscription, statut modifié sous précondition de révision et événement d’audit joints dans la même transaction Firestore. Un rejeu par le même reviewer restitue l’issue enregistrée. Les dossiers historiques sans preuve canonique de l’auteur restent en attente. Les écritures directes d’inscription via l’adaptateur sont refusées.
- Le gestionnaire distant d’inscription agent, encore fermé par défaut, exige une attestation App Check signée pour une application Web ou Android explicitement autorisée dans le projet staging. Le parcours privé ne dépend plus de Turnstile. App Check global et clients distants inchangés. Les routes de décision et d’inscription initiale restent réservées au banc local.
- 137 tests Learning API réussis, zéro échec. Les cas vérifiés comprennent le droit distinct, l’absence d’autovalidation, le rejet hors staging, les écritures atomiques, le rejeu, les jetons expirés et ceux d’une application non autorisée.
- Conditions distantes encore non vérifiées. Cloudflare refuse la lecture de la facturation avec le droit actuel. Firebase CLI demande une authentification dans l’environnement Codex. Aucune identité, clé, habilitation ni configuration App Check créée. Étapes suivantes avant ouverture : lecteur de preuves de consentement et coordonnées facultatives, traitement des doublons, affectation et suivi pédagogique, présences, synchronisation puis recherche et export. Pour Ramadan et Tabaski, reprendre les projets et activités existants et qualifier le lien entre demandes approuvées, distributions et stocks. Aucun nouveau chantier graphique.

## Candidat commun #300 et #301

- Parents GitHub `a077048f4fff29ed2fdf2087aa09f73b161c59a7` (stabilisation multi-appareils) et `b21976e6f03fb6335ff965c5f3606ef96daba7be` (lecture d’une admission Nour). Les deux PR sources restent en brouillon. Les sources V2.5, les composants du portail stabilisés et leurs styles sont conservés.
- Nour reprend le français à la première utilisation, puis la langue explicitement choisie. Les tests vérifient aussi les libellés FR/EN/AR des 15 options de profil. Les écrans métier et chacun des rôles nécessitent encore une recette trilingue complète.
- Le banc local vérifie le compte agent, l’affectation et le droit de lire une admission en attente. Il refuse la lecture hors périmètre. Les routes distantes de revue et décision restent fermées. Le prochain lot doit lier l’inscription assistée et la décision à l’affectation, puis éprouver l’enseignement, la présence et le rejeu de synchronisation sur données fictives. Aucun mécanisme de démonstration ne confère un accès opérationnel.
- Recette multi-appareils après autorisation de la publication staging du SHA commun. Utiliser l’URL canonique `wat-connect-staging`, le compte de recette existant avec son adresse vérifiée et les habilitations déjà attribuées. Se connecter indépendamment sur chaque appareil, vérifier le profil et les données de test, puis vérifier la reconnexion, la déconnexion et la reprise des écritures. Les mots de passe restent hors du journal. L’APK doit porter le même SHA que le Web.
- Autorisation de publication distincte pour la bascule du Web statique staging, avec conservation de la version précédente. Autorisation ciblée préalable pour un éventuel compte fictif supplémentaire ou une modification d’Auth/App Check. Autorisation ciblée préalable pour raccorder les routes privées Nour sur staging, après revue de leurs droits, du stockage et de l’isolation. Les règles Firebase restent inchangées durant cette livraison. Aucune modification de production, de facturation ou du compte fondateur.
- Preuve de la bascule précédente et version de retour arrière documentées dans le journal de la [PR #300](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/300). Le staging public sert toujours #298.

## Stabilisation multi-appareils après #298

- Candidat issu du SHA `84c58b26cb0d470469c0764281b03f12da03ea2d`. Les composants V2.5, les visuels et les droits Firebase sont conservés. Le masquage initial précède les scripts Firebase. La préférence de réduction des mouvements, le bouton Passer et le repli si l’image échoue sont pris en charge.
- Le français est la langue initiale. FR/EN/AR sont mémorisés et le portail change de langue sans rechargement. Les champs, la session, l’onglet actif et les données de rédaction restent en place. Les avertissements de remplacement comparent le contenu actuel au dernier état de référence.
- Le tableau de bord exige des lectures Firestore serveur et écarte les instantanés en cache ou avec écritures locales en attente lors de l’ouverture de session. Aucun nouveau compte distant ni changement de règles.
- Recette sur émulateurs Firebase et navigateurs Chromium avec un même compte fictif : Chrome aux dimensions téléphone et tablette, Edge sur Windows. Démarrage à froid, réduction des mouvements, identifiants incorrects, connexion, rechargement, déconnexion, reconnexion, calendrier RTL et brouillon conservé lors du changement de langue. Suite ciblée : 148 réussites, 6 TODO préexistants.
- Candidat à qualifier en recette physique Android et avec le compte staging existant. Le staging public reste à la version explicitement autorisée de #298. Le lot Nour admissions #300 reste séparé.

## Nour — rejeu HTTP des inscriptions agent

- Branche codex/nour-rejeu-http, empilée sur la PR #61 (01786feda857ed1c6d249f18b4b86f984a77a009).
- Identifiant d’opération invalide refusé avant transaction. Le test HTTP confirme qu’un rejeu retourne le même dossier sans nouvelle écriture.
- Tests API locaux : 128/128, dépendances simulées. Prochaine étape : recette du rejeu et de la révocation des droits avec des comptes Firebase staging autorisés.


## Nour — raccordement HTTP du parcours agent

- Branche : codex/nour-route-agent-staging, basée sur la PR #60 (a127620351263abd48a1b9013c38c3dcc08d3a8e).
- La fabrique du Worker relie le décodage HTTP au service transactionnel agent avec des dépendances injectées. L’activation exige le projet wat-connect-staging, un indicateur explicite et les dépendances serveur. Le Worker exporté par défaut conserve le 503.
- Tests locaux : 128/128. Le parcours HTTP utilise Firestore et l’autorisation simulés. Il vérifie les refus hors staging, la fermeture du parcours public, le rejet du JSON invalide et la réponse minimale après écriture.
- Reprise : vérifier les paramètres Cloudflare et les autorisations Firebase de staging avant tout raccordement effectif. Continuer la préparation des autres parcours hors ligne.


Dernière mise à jour : 22 novembre 2026
Branche suivie : feature/nour-central-management-foundation
PR #20 : ouverte, brouillon, non fusionnée — fix/lot8-club-onboarding-and-access vers audit/wat-connect-lot8-projects-club-khuddam.
PR #22 : ouverte, brouillon, non fusionnée — feature/nour-central-management-foundation vers fix/lot8-club-onboarding-and-access.

## État vérifié au 22 novembre 2026

- Dernier commit de code testé sur PR #22 : `50abacfbbd9223dfed4ff0a6471827d13086be7f`; PR toujours ouverte, brouillon, non fusionnée. Le rapport possède ensuite son propre commit documentaire.
- HEAD de la PR #20 : `655b90d0d34a915e36f65f7d4d79c11da4ae30e2`; PR ouverte, brouillon, non fusionnée. Cible conservée : `audit/wat-connect-lot8-projects-club-khuddam`.
- PR #22 reste empilée sur `fix/lot8-club-onboarding-and-access`, pas sur `main`. Après l’ajout du test sur les deux branches, GitHub a signalé `dirty`; l’analyse a isolé le conflit add/add sur le même chemin. Le test Lot 8 a été renommé, les deux tests sont conservés, et l’API GitHub indique de nouveau `mergeable_state=clean`. Aucune cible n’a été changée.
- PR #20, commit `269c675` : Firestore Emulator **129/129 réussis** (run 44993962097); build Android staging réussi (run 44993962095). Le commit `2899a93` ajoute trois tests de confinement Firebase : **132/132** (run 44994507222), build Android staging (run 44994507277). Le commit `6c03c9d` renomme le nouveau test pour éviter un conflit d’ajout avec le test existant de PR #22; revalidation **132/132** (run 44994890261) et Android staging (run 44994890246). Le correctif des règles de profil passe **134/134** tests (run 44996446023), Android staging réussi (run 44996446014). Le commit `91ff040` ajoute `maxlength=120` sur le formulaire et son test; suite **135/135** (run 44997248739). Le commit `655b90d` borne les entrées pédagogiques et aligne réponses/réflexions à 5 000 caractères : suite finale **138/138** (run 44997952811), Android staging réussi (run 44997952844). Les tests couvrent les dates impossibles, les années bissextiles 2028/2000 et les années communes 2027/1900.
- Historique des validations du correctif Lot 8 consigné sans masquer les échecs : `ffe59fb` a échoué à l’analyse à cause d’une ligne tronquée; `725413e` a passé 127/129, l’année bissextile étant encore erronée, Android a réussi; deux tentatives intermédiaires ont aussi échoué à cause d’un fichier de règles dupliqué. Le commit `269c675` repart du fichier intact d4c96e6, corrige le motif et passe les 129 tests. `2899a93` ajoute les tests de sélection du projet demo, de l'émulateur explicitement demo et du build Android staging. `6c03c9d` sépare son nom de fichier de celui du test NH-1, résout le conflit add/add sans changer la cible de PR #22. Le commit `d601cd8` resserre la validation des créations et mises à jour de profils apprenants sans modifier les données existantes; `91ff040` aligne le formulaire sur la limite de nom; `655b90d` ajoute des bornes d'identifiant/date et des maxima UI pour le texte apprenant.
- `.firebaserc` aux têtes PR #20 et #22 : défaut `demo-wat-connect`, alias staging `wat-connect-staging`; aucun alias production. La base de PR #20 sélectionnait `wat-connect` et a été sécurisée. Le test Firestore CI cible explicitement demo; le workflow APK fixe l’environnement staging.
- Inventaire des workflows/scripts PR #20 : aucun déploiement Firebase production n’est défini. Le processus de production n’a été ni exécuté ni modifié; il devra toujours choisir explicitement son projet. Les workflows Cloudflare staging restent distincts du Wrangler production.
- PR #22 code applicatif : les tests ciblés locaux étaient 115/115; CI du commit `bcaf337` : API 44992433833, Firestore Emulator 44992433789, Android staging 44992433810 — tous réussis. Le checkpoint `6d28ef4` a passé API 44994342212, Firestore 44994342156 et Android 44994342216; le checkpoint `eb6b42c` a les trois workflows réussis; le contrôle `cddb079` valide 110/110 API, 137/137 Firestore et Android staging; le commit de test de routes `6ebf91c` valide 111/111 API (run 44995615345), 137/137 Firestore (run 44995615324) et Android staging (run 44995615319). Preview de branche Cloudflare réussie (5413d640). Le commit `902f891` actualise le rapport; ne pas le présenter comme une nouvelle validation de code.
- Auth Firebase staging toujours non vérifiable : aucun CLI Firebase/gcloud, connecteur ni identité de service accessible. Aucun test contre Firebase réel. Permissions IAM/bindings non validés; routes API métier toujours fermées.
- Cloudflare consulté en lecture seule. Compte standard associé à `ongwafaalturathinternational@gmail.com`; `enforce_twofactor=false`. Les Workers `wat-connect-staging` et `nour-al-hidaya` ont bindings et routes vides, mais `workers.dev` et les previews sont activés sur les deux. Dernières mises à jour de déploiement visibles : staging 21 nov. 2026 11:29Z, production 18 nov. 2026 22:37Z. Le code API est non routé; les opérations d'inscription restent en 503 et les affectations en 404. L'affiliation institutionnelle et la protection 2FA restent à confirmer par WAT. Aucun réglage, secret ni déploiement n’a été modifié.
- Aucun compte réel, dossier réel, configuration de production, fusion ou déploiement production modifié/exécuté.

## Commits vérifiables

- 195853f — ajout du motif d'audit et extension de l'idempotence; tests, documentation et préparation Firebase staging.
- 6be8c3d — rapport de continuité initial WAT_CONNECT_PROGRESS.md.
- 067bdcc — correction du bloc previews Wrangler staging, test anti-régression et mise à jour du rapport; CI et Preview réussis.
- 52936f8 — test de rejeu update/revoke et mise à jour du rapport; tests locaux et CI réussis.
- 269c675 — règles de date calendaires reconstruites depuis la source intacte; Firestore 129/129 et Android staging réussis.
- 2899a93 — garde-fous de sélection `.firebaserc`, Emulator demo et Android staging; Firestore 132/132.
- 6c03c9d — test renommé pour lever le conflit add/add; Firestore 132/132, Android staging, PR #22 revenue à `clean`.
- 6d28ef4 / eb6b42c — rapports de progression; tests applicatifs, Firestore Emulator et APK staging réussis.
- 084d7bb — checkpoint de résultats PR #20/#22.
- fcae17f / d601cd8 — validation type/longueur des mises à jour de profil, rôle/e-mail immuables, tests d'écriture non propriétaire.
- 91ff040 — limite UI du prénom/pseudonyme à 120 caractères et test; Firestore 135/135, Android staging.
- 655b90d — bornes des données pédagogiques privées et limites UI texte; Firestore 138/138, Android staging.
- 6ebf91c — test API confirmant que les routes HTTP grant/update/revoke restent fermées; 111 tests API, 137 tests Firestore et Android staging réussis.
- CI associée : API run 44990071689 (success), Firestore run 44990071677 (success), Android staging run 44990071687 (success).

## Tâches terminées

- Audit technique initial des PR #20 et #22, branches, dépendance de base et état CI.
- Revue de cohérence de l'architecture WAT Connect et NH-1 : référentiels communs; modules distincts; moindre privilège; séparation des données bénéficiaires privées; routes NH-1 fermées.
- Contrôle statique des scripts Firebase et Wrangler par environnement; ajout du garde-fou de configuration `.firebaserc` sur la branche PR #20.
- Durcissement des motifs d'audit/idempotence des affectations et tests de rejeu/concurrence.
- Extension des tests aux rejeux update/revoke avec changement de patch, version et motif.
- Navigation portail : liens publics conservés sur mobile, retour à la ligne et focus clavier visibles; test de régression dédié.
- API assignment : test dédié à l'absence de routes HTTP grant/update/revoke (404), aucune route métier ajoutée.
- Profils apprenants : validation de type/longueur sur les champs modifiables, horodatage serveur exigé, rôle/e-mail immuables; les champs absents des profils historiques restent facultatifs en mise à jour. Le champ prénom/pseudonyme et les règles partagent la limite de 120 caractères.
- Données pédagogiques privées : identifiant d’élément <=120 caractères, date réelle ISO, textes <=5 000 caractères; interface réponses/réflexions alignée.
- Isolement Firebase : `.firebaserc` par défaut demo, alias staging, tests automatisés du projet Emulator et du build Android; aucun déploiement Firebase production trouvé dans les scripts/workflows de la branche Lot 8.
- Preview de branche Cloudflare réussie après l'ajout du bloc Wrangler staging; URL publique. Elle est distincte du déploiement production et n'utilise aucun binding. Ne saisir aucune donnée réelle dans l'aperçu.
- Inventaire Cloudflare staging en lecture seule.
- Diagnostic Cloudflare du build échoué; correction Wrangler staging, test et Preview validés.
- Audit des profils apprenants : correction du contournement de validation en update et tests positifs/négatifs d'ownership, rôle, tailles, types et horodatage.
- Audit des données pédagogiques privées : contrôle des identifiants/dates et limites de texte synchronisé, avec tests Emulator et test UI.

## Tâches restantes

1. Maintenir le blocage Firebase documenté : aucun CLI, identité ni liaison Firebase accessible. Ne pas tenter d'accéder à des comptes réels.
2. Valider l'identité institutionnelle WAT, le rôle IAM minimal Firestore/Auth et les bindings/secrets staging. État actuel : aucun binding/secrets; pas d'accès Firebase vérifié. Ne pas ouvrir les routes avant preuve des autorisations et de bout en bout.
3. PR #20/#22 : les deux sont ouvertes en brouillon, sans revue formelle ni fusion, et GitHub les signale mergeables. PR #22 a six fichiers en commun avec PR #20; le diff de branche reste grand car NH-1 est empilé au-dessus du jalon Lot 8. Ne pas changer la base sans arbitrage ni nécessité technique.
4. Poursuivre les tests Emulator uniquement avec identités/données fictives; vérifier l'atomicité, la concurrence, la confidentialité et le refus des clients.
5. Après les garde-fous NH-1, reprendre les modules WAT Connect dans l'ordre de la feuille de route sans fusionner leurs responsabilités.

## Décisions/éléments attendus de WAT

- Confirmation du propriétaire institutionnel du compte/projet Firebase staging et de l'identité de service dédiée, si la CLI ne permet pas de le vérifier.
- Validation du modèle de rôles/scopes et des périmètres NH-1 par WAT avant toute attribution réelle ou activation.
- Les exigences de protection des mineurs et les taxonomies restent à confirmer selon les documents NH-1 déjà préparés.

## Prochaine action

1. Poursuivre l’audit statique de la feuille de route et des dépendances de modules depuis les documents du dépôt; effectuer les corrections indépendantes avec données fictives.
2. Maintenir la demande de validation institutionnelle Firebase staging (propriétaire, identité de service et IAM minimal) et garder les routes fermées jusque-là.
3. Demander à WAT de confirmer le compte Cloudflare institutionnel et le mécanisme d’application de 2FA; inventaire distant maintenu en lecture seule.
4. Suivre les contrôles CI/mergeabilité des PR #20/#22 après chaque commit. Ne jamais fusionner, déployer production, toucher aux comptes/dossiers réels ni ouvrir les routes.


## Point de reprise vérifié — 22 novembre 2026

- Vérification du commit courant PR #22 : `c4bda0c4e9101245bf2b09a10d05e765de30fe6c` (la tentative précédente n'avait pas encore enregistré de nouveau checkpoint).
- Résultats GitHub Actions observés pour ce SHA : API NH-1 **111/111 réussis** ([run 44998277146](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/44998277146)); Firestore Emulator **143/143 réussis** ([run 44998277075](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/44998277075)); build Android staging **réussi** ([run 44998277138](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/44998277138)).
- État GitHub relu : PR #22 ouverte, brouillon, non fusionnée, `mergeable=true`, base Lot 8 conservée; PR #20 ouverte, brouillon, non fusionnée, `mergeable=true`. Aucune revue formelle sur la PR #22.
- Le rapport précédent indiquait encore des résultats antérieurs (API 111, Firestore 138) et un ancien HEAD; cette actualisation corrige ces éléments pour le commit vérifié.
- Aucun accès Firebase réel, changement de compte ou de données, ouverture de route, fusion, déploiement ou modification production n'a eu lieu.

## Correctif de validation des dates d'affectation — 22 novembre 2026

- L'audit de learning-assignment-service.js a révélé que Date.parse acceptait des jours impossibles par normalisation (ex. 30 février). Le validateur vérifie maintenant mois/jour, heures, secondes et années bissextiles selon le calendrier grégorien.
- Tests ajoutés : 30 février rejeté sans reçu ni événement d'audit; 29 février 2028 accepté. Commit code/test : 29085c89ff60b466443a242d72b56d990a1ce994 / b884bcd94cff790ca30f60d4cdc89d322f316f81.
- CI du dernier commit de code b884bcd observée réussie : API NH-1 [run 44998802975](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/44998802975), Firestore Emulator [run 44998802992](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/44998802992), APK staging [run 44998802961](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/44998802961). Les jobs API, règles et build sont tous au statut success.
- .firebaserc vérifié : défaut demo-wat-connect, alias staging wat-connect-staging. package.json et le workflow Firestore lancent explicitement l'émulateur sur demo-wat-connect; le build Android CI force staging. Cette vérification statique n'exécute aucun processus de publication production.
- La PR #22 conserve sa cible fix/lot8-club-onboarding-and-access, état GitHub mergeable=true, ouverte et brouillon; PR #20 reste aussi ouverte, brouillon et mergeable sur sa cible prévue. Aucun changement de cible.
- Routes métier fermées. Aucun accès Firebase réel/IAM validé, compte/dossier réel touché, changement de production, merge ou déploiement.

## Revalidation finale et dépendances — 22 novembre 2026

- Correctif de validation d'affectation/politique et scope privé canonique vérifiés au commit 50abacfbbd9223dfed4ff0a6471827d13086be7f. API NH-1 succès (44999282465), Firestore Emulator succès (44999282464), Android staging succès (44999282481). La tentative de test précédente (run 44999189171) a échoué sur une attente incohérente du test de date future; correction documentée, puis test relancé avec succès.
- La proposition de matrice et les fixtures utilisent maintenant le même scope privé que le contrôle d'accès serveur : learning.beneficiaries.private.read. Aucun accès n'a été attribué.
- Dépendance PR #21 relue en lecture seule : ouverte, brouillon, non fusionnée et mergeable; bootstrap/documentation explicitement limités à wat-connect-staging. Elle reste distincte de #20/#22; aucun compte ni configuration n'est changé.
- PR #20 (branche Lot 8) et PR #22 restent ouvertes en brouillon, non fusionnées et mergeable; cibles conservées. PR #22 reste empilée sur la base Lot 8, car son fond NH-1 en dépend. Aucune activation de route.
- Une fois le rapport commité, le HEAD de PR #22 est documentaire; le dernier commit code validé demeure 50abacf. Firebase institutionnel/IAM et bindings restent non vérifiés; Cloudflare reste en lecture seule. Pas de données réelles, production, merge ou déploiement touchés.

## Concurrence d'idempotence — 22 novembre 2026

- Nouveau test de rejeu concurrent identique sur grant : un appel initial et un replay, même identifiant d'affectation, un seul reçu, une seule version et un seul événement d'audit.
- Commit de test `106202c0be11c29841c4e6b9d25582213af58e1e`; CI complète réussie : API NH-1 44999694218, Firestore Emulator 44999694234 et APK Android staging 44999694200.
- Les routes restent fermées; aucun accès Firebase réel, donnée réelle, fusion ou déploiement.

## Sécurité des candidatures et Cloudflare — 22 novembre 2026

- PR #20 : correction des limites contournables côté client pour les tableaux compétences/intérêts des candidatures. Les règles serveur exigent une liste de 0 à 20 valeurs texte, chaque valeur de 1 à 120 caractères, et au plus 500 caractères concaténés par champ. Le registre bénévoles actif conserve ses contrôles d'origine.
- Le contrôle avait d'abord échoué (138/139) car le helper avait été ajouté sans être relié au match volunteerApplications; le test diagnostique a identifié une compétence de 121 caractères acceptée. Le helper a ensuite été raccordé au bon match, et son application accidentelle aux règles de bénévoles actifs a été annulée.
- Commit final vérifié sur PR #20 : e3b04361436f32425c86cf3b971e859265162d23. Firestore Emulator **139/139** (run 45000655220) et APK Android staging réussi (run 45000655207).
- Inventaire Cloudflare strictement GET : identité connectée ongwafaalturathinternational@gmail.com; compte standard, enforce_twofactor=false. Workers wat-connect-staging et nour-al-hidaya : bindings vides, routes vides, sous-domaines workers.dev et previews activés. Derniers déploiements consultés : staging 21 nov. 2026 11:29Z; nour-al-hidaya 18 nov. 2026 22:37Z. Aucun Worker, secret, réglage ou déploiement modifié.
- État GitHub après calcul : PR #20 et #22 ouvertes, en brouillon, non fusionnées et mergeable=true. #22 conserve sa cible Lot 8; aucune fusion, ouverture de routes, opération Firebase réel ou déploiement production.


## Revalidation du HEAD PR #22 — 22 novembre 2026

- HEAD vérifié : c14d7adba8e9a435c1bd9e64d2dcdf0ca5ce365a. Les trois contrôles GitHub Actions associés sont maintenant terminés et réussis : API NH-1 **113/113** (run [45000904640](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45000904640)), Firestore Emulator **144/144** sur demo-wat-connect (run [45000904631](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45000904631)), APK Android staging (run [45000904646](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45000904646)). Les logs ont été consultés; Firestore affiche les refus PERMISSION_DENIED attendus par les tests négatifs, sans échec de test.
- Relecture du service d'affectation au HEAD : grant/update/revoke normalisent et conservent le motif dans l'événement append-only; son hash de requête inclut le motif et tous les champs métier/version pertinents. Les reçus et l'audit sont créés atomiquement avec la mutation, avec préconditions Firestore et détection du rejeu concurrent. Les tests de rejeu/motif et de concurrence sont dans les 113 tests API réussis.
- .firebaserc demeure explicitement isolé : défaut demo-wat-connect, alias staging=wat-connect-staging; le workflow Emulator passe --project demo-wat-connect, et le build Android impose le routage wat-connect-staging. Aucun workflow/script de publication Firebase production n'a été exécuté. Aucun changement de configuration production.
- État relu : PR #20 et #22 ouvertes, brouillons, non fusionnées et mergeable=true. #22 conserve fix/lot8-club-onboarding-and-access comme base empilée de PR #20; aucune cible changée.
- Intégration réelle toujours en attente : identité institutionnelle WAT, permissions IAM minimales et bindings/secrets staging non validés. Aucun accès Firebase réel disponible. Routes métier maintenues fermées; aucune mutation de comptes ou données réelles, fusion ou publication.


## Traçabilité d'audit et plan de tests actualisé — 22 novembre 2026

- L'audit du contrat d'intégration a révélé que requestId était utilisé par le reçu idempotent mais absent de l'événement d'audit. Correctif code sur PR #22 : commit ca7b7f34f23a9c55facaddf8055b31cbd267dd77; chaque mutation grant/update/revoke conserve maintenant requestId dans son événement, dans le même commit atomique que le registre et le reçu.
- Tests complétés au commit 62c46395771df3a02b24370282ac400ea517f92c : API NH-1 **113/113** (run [45001429794](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45001429794)); Firestore Emulator **144/144** (run [45001429714](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45001429714)); APK Android staging réussi (run [45001429748](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45001429748)). Les tests assertent maintenant le requestId de grant/update/revoke, et conservent les vérifications du motif, du rejeu sans audit en double et de la concurrence.
- Le plan docs/testing/learning-staff-assignment-test-plan.md a été corrigé au commit db2dcb7998541b6d48adb1cd741c2e1e810c29b8 : couverture effectivement exécutée séparée des prérequis de l'intégration réelle staging; niveaux de tests, limites des mocks et décisions WAT sont clarifiés.
- État courant avant ce checkpoint documentaire : PR #22 ouverte, brouillon, non fusionnée, mergeable=true et toujours ciblée sur fix/lot8-club-onboarding-and-access. PR #20 reste ouverte, brouillon, non fusionnée, mergeable=true.
- Aucun accès réel Firebase, changement IAM/binding, compte/dossier réel, configuration de production, route, fusion ou déploiement manuel n'a été touché. L'identité WAT/IAM reste non vérifiée; les routes restent fermées. La prévisualisation Cloudflare de branche est générée automatiquement par l'intégration existante; elle n'est pas le Worker staging autorisé et ne doit recevoir aucune donnée réelle.


## Durcissement des transactions Firestore NH-1 — 22 novembre 2026

- Sur la branche de fondation, le client REST Firestore refuse désormais toute précondition qui ne correspond pas strictement à l'opération : `create` exige `exists:false`; `update` exige un `updateTime` non vide. Les objets de précondition ambigus ou contenant plusieurs critères sont rejetés avant tout appel réseau.
- Les commits atomiques refusent également deux écritures visant le même document dans une seule transaction. Cela évite les lots ambigus et renforce la garantie d'idempotence pour le registre d'affectations, les reçus et le journal d'audit.
- Tests ajoutés dans `tests/learning-api-firestore.test.js` pour les préconditions croisées, les critères ambigus et les cibles dupliquées.
- Commits : correction `4d0bbe77f60867a1cb523b755cd8943b3d14bcc6`; tests `91bd403b7e9de8a06b6d70970e80e0e032855baf`.
- CI du commit de tests : workflow NH-1 learning API **success** (run [45064716371](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45064716371)). Au dernier contrôle, les workflows Firestore rules (run [45064721595](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45064721595)) et APK Android staging (run [45064721725](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45064721725)) étaient encore en cours.
- Aucun endpoint d'inscription n'a été ouvert; aucune donnée réelle, identité de service, clé, permission IAM, secret, binding Cloudflare ou configuration de production n'a été modifié.


## Complément de durcissement Firestore — reçus immuables — 22 novembre 2026

- Les collections de reçus d'idempotence et de synchronisation (`learningRegistrationReceipts`, `learningAssignmentReceipts`, `syncReceipts`) sont désormais append-only, au même titre que le journal d'audit : création autorisée par le client serveur, modification refusée.
- Les transactions groupées n'autorisent les mises à jour que sur le registre `learningStaffAssignments`; les reçus et événements d'audit restent des créations protégées.
- Tests ajoutés pour interdire la modification des reçus via les méthodes simples et les transactions groupées.
- Commits : `6313411306eebed255a1afbd057707f4343bdab4` (code) et `aa1f73f7fcfcdc36e16bcd5dea2f1abdc728f51e` (tests).
- Validation CI du HEAD de test : **116/116 tests NH-1 réussis, 0 échec** — run [45064865798](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45064865798).
- La protection des écritures atomiques et l'immutabilité des reçus sont donc vérifiées par CI. Aucun endpoint métier n'est activé et aucun accès aux données réelles n'a été ouvert.


### Complément de validation CI sur le commit précédent de fondation

Les deux contrôles qui étaient encore en cours lors du point précédent sont terminés avec succès sur le commit `91bd403b7e9de8a06b6d70970e80e0e032855baf` : règles Firestore **success** (run [45064721595](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45064721595)) et build APK Android staging **success** (run [45064721725](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45064721725)). Ces workflows précèdent le dernier durcissement append-only; le dernier commit dispose séparément de sa validation NH-1 116/116 réussie. Aucun déploiement de production.


## Validation stricte du registre des autorisations équipe — 22 novembre 2026

- Revue de `workers/learning-api/src/staff-auth.js` : le parseur de scopes acceptait auparavant une liste partiellement malformée en filtrant silencieusement les valeurs non textuelles. Le contrôle renforce maintenant le format du registre : liste présente, maximum 100 scopes, chaque valeur conforme au format de scope et aucune entrée dupliquée. Tout registre malformé est refusé avec `staff_access_invalid`; aucun droit n'est accordé sur la base d'une liste partiellement interprétée.
- Trois tests ajoutés : valeur malformée, doublon et liste dépassant 100 entrées.
- Commits sur la branche NH-1 : `e35bc524d4ce5571ac8880c4b4c8343f2a45a1a1` (code initial), `55eb3d281a0cf15ac6efe18df3fc512f4beec363` (tests), `eb7334b6cc2ebe0b893bb87d37b562a7dc138a4a` (correction d'échappement regex après détection CI).
- Les exécutions API déclenchées sur les commits intermédiaires ont échoué à cause de cette expression régulière trop échappée; l'échec a été identifié dans les journaux, puis corrigé. Les exécutions Firestore/Android de ces commits n'étaient pas encore toutes terminées lors de ce point.
- PR #22 reste ouverte, en brouillon, non fusionnée; sa cible Lot 8 est inchangée. Aucune route métier ouverte, aucun accès Firebase réel, donnée réelle, secret, IAM ou production modifié.


### Résultat après correction du contrôle des scopes — 22 novembre 2026

- Le contrôle NH-1 a été relancé sur le commit code `eb7334b6cc2ebe0b893bb87d37b562a7dc138a4a` : **119/119 tests réussis, 0 échec** (runs API [45065153633](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45065153633) et [45065159005](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/45065159005)).
- La vérification inclut les nouveaux cas de scopes malformés, dupliqués et de liste trop longue.
- Les workflows Firestore Emulator et APK Android du commit documentaire `09fd181a66884c7189c40524af5bad163a21cfb8` étaient encore en cours au moment de la lecture. Ils ne sont pas annoncés comme réussis.

## Reprise contrôle des affectations
Le contrôle de lecture valide la période et les doublons de droits de chaque affectation avant toute autorisation. Le service d’écriture et la politique d’accès partagent la même validation de période. La branche codex/nour-perimetres-registre couvre un registre mêlant une affectation autorisée et une affectation mal formée. Les routes publiques restent fermées en attente des prérequis staging.

PR #54, branche codex/nour-perimetres-registre. Les 120 tests API et les contrôles de syntaxe passent localement. Le filtre de CI inclut désormais la branche de centralisation comme cible de PR pour les changements API. Le résultat distant doit être vérifié après publication.

## Reprise frontière HTTP des demandes d’inscription
Branche codex/nour-inscription-demande, sur #54 (3d4d603, CI API verte). Le lecteur serveur accepte un objet JSON UTF-8 et borne le flux à 16 Kio par défaut même sans taille déclarée fiable. Suite API : 122 tests locaux. Le lecteur ne vérifie pas encore les champs métier et n’est relié à aucune route. Champs indispensables, protection anti-abus, écriture atomique et recette staging restent à traiter. Le filtre CI couvre les PR API empilées sur les branches codex/nour-*.

## Reprise des demandes Nour par identifiant d’opération
Branche codex/nour-idempotence-demande sur #55 (61bb8ea, CI API verte). Le serveur dérive une clé de reçu par contexte et UUID, puis une empreinte HMAC de la charge validée. Une répétition de la même demande reproduit les deux valeurs; un contenu différent sous le même UUID change l’empreinte. 124 tests API locaux. Cette étape ne définit aucune unicité métier. Il reste à rattacher ces valeurs à une écriture atomique, définir la durée de conservation et garantir la stabilité ou la lecture des anciennes clés durant toute la fenêtre de reprise. Aucun secret réel utilisé et aucune route ouverte.

## Reprise de l’écriture atomique Nour
Branche codex/nour-inscription-atomique sur #56 (c3aa7ed, CI API réussie). Le service interne crée ensemble l’inscription en attente, son reçu et le journal. Une réponse perdue est rapprochée par le reçu existant. 126 tests API locaux. Le bénéficiaire et le périmètre doivent être résolus et autorisés par le futur appelant. La création du nouveau bénéficiaire et le trajet public restent à traiter. Aucun appel distant ni modification des règles.

## Reprise parcours agent Nour
Branche codex/nour-inscription-agent, sur #57 (5d1f254, CI API réussie). Le service interne vérifie séparément la lecture du bénéficiaire dans son inscription active et le droit de création dans le groupe cible, puis prend programme, structure, site et période du groupe serveur. L’audit consigne l’acteur. 127 tests locaux. Le scope proposé learning.beneficiaries.create n’est attribué à aucun compte et les routes restent fermées. Les essais staging et le contrôle à l’écriture des références modifiées pendant la décision restent à traiter.

## Transaction des inscriptions par agent
Branche codex/nour-inscription-transaction sur #58 (`9bc81bf`, CI API réussie). Les lectures Firestore du contrôle agent, des références et du reçu passent par la même transaction que le lot d’écriture; si l’opération n’écrit rien, l’adaptateur demande l’annulation. 128 tests API locaux, transport HTTP simulé. La vérification de l’identité Firebase Auth reste extérieure à la transaction. Aucun accès distant et aucune route activée. La recette staging devra vérifier les écritures refusées si une référence change pendant la décision.

## Reprise après conflit d’inscription
Branche codex/nour-inscription-conflit, sur #59 (32db82d, CI API réussie). Après un conflit Firestore à l’écriture, une seule nouvelle transaction revalide les droits et les références. Le test simule un retrait du droit entre les tentatives : aucun second commit n’est lancé. Deux conflits successifs produisent un résultat 409. Suite locale 128 tests. La recette de concurrence sur l’environnement staging et l’ouverture des routes restent à faire.

## Nour — confirmation locale de synchronisation

- Branche codex/nour-sync-confirmation, basée sur codex/nour-sync-onglets (8ed1647305a567e4ad74129c411e0a7b6aee310f).
- En cas d’échec du stockage local après un envoi Firestore, le compteur ne confirme pas l’élément et la boucle laisse la file disponible pour une tentative ultérieure.
- 8/8 tests locaux de synchronisation avec doubles de stockage. Recette ultérieure sur Android staging et deux onglets avec données de test.
