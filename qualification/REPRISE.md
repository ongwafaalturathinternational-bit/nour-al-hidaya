# Cycle 18 · Vérification de l’adresse V68

[PR 349](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/349) · b82e5dd8bdddabb932b364b8e094f0fe8651d57f · paquet Web 18102273257 · SHA-256 d79681664b9178fd50e57807a850b5c9fffcd0c4e75858766926d5350f804ffb.

A12 V67 · le message « Profil enregistré. Envoi du courriel non confirmé » est émis après création du compte et acquittement Firestore. Pas de message trouvé dans la boîte dédiée selon la Présidence. Cause initiale non journalisée. Aucune réinscription. Conserver les versions précédentes.

[Qualification sur émulateurs](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52420568439) · compte fictif préexistant, vérification du profil sans envoi, renvoi unique, lien vérifié et accès individuel. Pas de synchronisation des travaux avant confirmation du courriel.

Sur [Nour staging](https://wat-connect-staging.ongwafaalturathinternational.workers.dev/nour-al-hidaya), utiliser « J’ai déjà un compte » et « Vérifier mon profil de recette ». NH-EMAIL confirme le profil serveur en attente de vérification. Saisir à nouveau les mêmes identifiants, choisir une fois « Renvoyer le courriel de vérification ». NH-SENT indique une demande acceptée par Firebase, livraison à constater séparément. NH-LIMIT ou NH-QUOTA impose de suspendre les demandes. NH-NET ou NH-SEND indique un envoi non confirmé. En cas de NH-OK, aucun renvoi. Ne communiquer que les codes de statut. Reprendre ensuite les essais de conservation et de synchronisation avec le PC.

Staging V68 à 100 % · version f8bb11e8-9f76-44bb-b5ae-3d6e0cc77f75 · déploiement d8f76cdd-572d-4a4c-85c8-41c768b4442a · retour V67 ee3aa25f-64ec-48ef-9627-c2c24c080297. Serveur V50 inchangé et 25 liaisons conservées.

[Première réception](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52420851636) puis [réception complémentaire](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52420938132) · 15 fichiers modifiés conformes, sondes réussies.

[Android V68](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52420719521) · 48 ressources, variante essai68, version 68001. Renvoi disponible dans Chrome sans réinstallation. Conserver V67.
- APK SHA-256 55ea7fdb5c1f09a0b3deb3e161d6f3ef803611e99ff4bedb9395c63234fd3281
- Certificat de recette 6007bf95ca9c871865b87544a681cdc2c53daac1f771f0cb6a2389ab4a305ce2
- Pilote non signé feed22feba245baf109c2c7f8b6d7d8aefbb4e20b47d236440fd81088df062b7

Dernier constat V68 · NH-AUTH avec auth/invalid-credential. Cette tentative a échoué avant lecture du profil et renvoi du courriel. Elle ne détermine pas lequel des identifiants est en cause ni la cause initiale de non-réception. Conserver les acquis V67. Vérifier la saisie du compte fictif dédié. En cas de doute sur le mot de passe, utiliser une seule demande de récupération sur cette boîte confirmée, sans réinscription ni communication de secret.

A12 · courriel de récupération non reçu après la demande. Le message générique de récupération ne prouve pas la correspondance de l’adresse avec un utilisateur. Suspendre les envois. Prochaine vérification en lecture seule par le dépositaire habilité dans Authentication du projet wat-connect-staging, uniquement sur la boîte dédiée. Aucun nouvel utilisateur, aucune modification de compte ou de règle.

A12 · Rectification après consultation de la liste Auth staging. Aucune création récente visible. Les paquets Android V67 et Web V68 sélectionnent le même projet staging et la même clé cliente. Le message V67 indique une écriture acquittée côté application. Présence actuelle du compte et du profil non confirmée. Actualiser puis rechercher uniquement la boîte dédiée en lecture seule. Aucun renvoi ni réinscription.

A12 · Recherche exacte de la boîte dédiée dans Authentication staging négative selon la Présidence. Prochaine étape en lecture seule dans Firestore (default), collection users, filtre displayName égal au pseudonyme fictif saisi, comparaison locale du champ email. Ne publier aucune donnée ni relancer les envois ou la création.

A12 · Vue Firestore (default) users communiquée, seuls les anciens documents de recette sont visibles. Aucun profil nouveau observable, cause V67 indéterminée. Reprise proposée sur Web staging V68 depuis le téléphone, une seule tentative avec la même boîte fictive, arrêt au premier résultat. Aucun ajout manuel ni renvoi.

## V69 Web · PR 350
cb2a1e29261ae30648e6d435653d61dfc8a7c720 · paquet 18105248820 · SHA-256 d0c6422b10962cc0c2241d96dae5ee6693b3a58d9088cb76a257f39195ac7869
Staging à 100 % a31d0730-5e1b-44af-a38e-03c635d06ca2 · déploiement 40d4e23c-9857-49a3-bc8e-861a2b6fef3d · retour V68 f8bb11e8-9f76-44bb-b5ae-3d6e0cc77f75. ETag serveur V50, configuration et noms/types des 25 liaisons identiques. Six tests ciblés réussis.
V68 · création Auth initiale puis profil non confirmé, aucun envoi, identité absente après essai. Refus Firestore suivi de l’annulation plausible. Bloc users non retrouvé dans la console selon le dépositaire. Comparer les règles actives au dépôt en lecture seule avant toute suite. Aucun changement de règles, aucune nouvelle inscription. V69 précise les échecs futurs.

## V70 Web · PR 351
f14f53989090857b245cd57d5deb669e540e32a0 · paquet 18106149328 · SHA-256 97ddf7a379ff29efd09e492b900aa29b24410a13071619b43dd9540c098ab643
Staging 100 % 1833bd85-504c-44a4-8186-e93ce01d3ed8 · déploiement f9b1071b-6f41-4ec9-8e6f-3b465fd9a1f8 · retour V69 a31d0730-5e1b-44af-a38e-03c635d06ca2. Serveur V50, 25 liaisons et configuration conservés.
La fonction signedInAs visible en console exige email_verified. Aucune modification Firebase distante. Émulation Auth et Firestore sur projet demo avec la condition renforcée, parcours accepté (52430251971). Vérification de l’adresse avant lecture ou création du nouveau profil. Inscription en deux étapes, même navigateur normal, marqueur local lié au compte, sans stockage des champs. Relire le profil et refuser tout écrasement. Reprise A12 dans Chrome sur Nour staging, étape 1, attendre le code avant la suite. APK V67 intact.

Réception 52430620584 réussie · 15 ressources V70 servies et sondes staging conformes. Livraison réelle du courriel à vérifier sur A12.

A12 · V70 Web, étape 1 acquise selon la Présidence. NH-SENT et réception effective du courriel de vérification. Reprise sans réinscription ni renvoi, validation du lien puis connexion dans le même navigateur avant création du profil fictif.

A12 · V70 Web. Affichage de l’étape 2 confirmé par la Présidence. Adresse vérifiée et connexion reconnues. Enregistrement du profil fictif individuel et accès à l’espace Apprenant encore à confirmer.

A12 · V70 Web. Après enregistrement du profil fictif, ouverture de l’espace Apprenant confirmée par la Présidence. Synchronisation PC et fonctionnement hors connexion de cette session à qualifier.

A12 · V70 Web. La note fictive reste affichée après saisie selon la Présidence. Prochain constat sur PC en session isolée, même compte et même leçon, sans ressaisie. Synchronisation et persistance après réouverture encore à confirmer.

V70 Web · La Présidence confirme que la note de réflexion saisie sur le Samsung A12 apparaît sans ressaisie sur PC dans la même leçon. Sens A12 vers PC acquis pour cette note. Prochain essai dans le sens inverse, en conservant la première ligne.

V70 Web · La Présidence confirme que les deux lignes apparaissent sur le Samsung après actualisation, dont la seconde ajoutée sur PC. Synchronisation en ligne dans les deux sens acquise pour cette note et ce compte fictif. Suite prévue, ajout hors connexion sur A12 puis contrôle du transfert au retour du réseau.

V70 Web · A12 hors connexion. La Présidence confirme que les trois lignes de la note restent visibles après navigation Précédent puis Suivant dans la leçon. Transfert de la troisième ligne au retour du réseau et conservation après fermeture non vérifiés.

V70 Web · Étape 7 acquise selon la Présidence. Les trois lignes, dont celle ajoutée hors connexion sur A12, apparaissent sur le PC après retour du réseau et actualisation du PC. Prochain essai, réouverture hors ligne de la leçon après fermeture de l’onglet sur A12.

V70 Web · Étape 8 non concluante sur Samsung. La page ne se rouvre pas hors connexion via l’historique. Quatrième ligne non vérifiée. Le test Chromium reproduit le défaut pour le lien de révision. Aucun effacement de données.

## V71 Web · PR 352
5eea672ad3cf6d03995778c23bdfdf4644ef3c32 · artefact 18120409310 · SHA-256 1ff5b553def332225ba30d2ea3d40dfd8eea8f6c5f340cda70fcd61f602894c2
Staging 100 % 6c72579f-4ff2-4e89-99a1-89a4d250b005 · déploiement fce3307f-1388-42b9-a6d5-b5894928bec7 · retour V70 1833bd85-504c-44a4-8186-e93ce01d3ed8. Serveur V50, noms et types des 25 liaisons et paramètres préservés.
Émulation 52464167449 réussie. Reprise après fermeture sans réseau, profil sur appareil de confiance uniquement, règlement associé au compte. Prochaine étape physique, retrouver la quatrième ligne dans le même Chrome après reconnexion avant de préparer le stockage sur A12. Ne pas l’activer sur PC partagé.

Réception V71 réussie · GitHub Actions 52464511133. Les 15 fichiers modifiés ont été servis aux empreintes attendues. Réouverture de la page publique hors connexion validée dans Chrome sans compte et sans stockage de profil par défaut. Restauration d’un profil fictif et de la note en attente validée séparément sur émulateurs. Confirmation physique avec le Samsung A12 encore requise.

A12 · La Présidence confirme les quatre lignes dans la leçon après reconnexion, sans ressaisie. À confirmer sur PC, puis essai de réouverture sans réseau après préparation du Samsung sur V71.
Android 52464570709 · paquet de recette isolé essai71 (71001), 48 ressources Web vérifiées, contrôle de signature réussi, pilote non signé conservé. Aucun usage de clé institutionnelle. 
- SHA-256 APK recette bd7d316579302e80d578a099ae1f904ddca9b1fa033c814d03428a31fe67b9c7
- SHA-256 pilote non signé 90319374243b6bd17d398b09b9abfed81ebdbbd6c1139717dca2a3b7834cdd76

V71 Web · Étape 9. La Présidence confirme le message de profil hors connexion activé sur le Samsung A12. Prochaine étape, ajouter une cinquième ligne hors réseau puis rouvrir la leçon après fermeture de l’onglet, toujours sans réseau.

V71 · A12 étape 10, interface visible sans réseau, formulaire de connexion et bandeau indiquant un cache indisponible au moment de la capture. Conservation de la cinquième ligne non établie. Conserver les données du navigateur, ne rien ressaisir. V72 PR 353 en qualification.

A12 V71 · Le formulaire et le bandeau ont persisté 30 secondes hors réseau. Après reconnexion et actualisation, la Présidence confirme que les cinq lignes sont présentes. Réouverture sans Internet non acquise. Ne pas effacer les données, ne pas ressaisir la note.

## V72 Web · PR 353
b375dc65d4a8c5f83bd201d8e76184bd37ff455a · artefact 18123846821 · SHA-256 38a577d5279a72858bee23f1f476425426f6bbfc688fcc1310d01fbbdc3849c0
Staging 100 % b8ea794a-1c12-44dc-a694-935520554209 · déploiement 19d1c173-8f4b-4b05-8304-65817459c6aa · retour V71 6c72579f-4ff2-4e89-99a1-89a4d250b005. Serveur V50 conservé et 25 liaisons identiques en nom et type.
Émulation Auth/Firestore 52471910593 réussie, page et profil contrôlés séparément. Confirmer NH-READY sur le Samsung avant de couper le réseau. Ne pas activer sur PC partagé.

Réception V72 52472361381 réussie, 15 ressources conformes après revalidation du cache et réouverture hors connexion sans compte confirmée. Le premier contrôle de l’URL versionnée des activités avait relevé une empreinte différente. La session hors réseau sur le Samsung reste à confirmer.

A12 · Étape 11, NH-UPDATE. Lecture du profil local réussie, disponibilité de la page hors ligne non confirmée. Laisser terminer le téléchargement puis fermer les onglets de staging et rouvrir dans le même Chrome, sans effacer le stockage.

A12 · Étape 12. NH-READY confirmé par la Présidence après réouverture de Nour en ligne. Profil local et ressources V72 détectés. Prochaine vérification sans réseau, fermer puis rouvrir la page et consulter les cinq lignes sans modifier la note.

A12 · Étape 13 validée par la Présidence sur Chrome V72. Après fermeture de l’onglet et réouverture par l’historique sans réseau, accès à l’espace Apprenant et aux cinq lignes de la note. Reste à confirmer leur présence sur le PC partagé en session privée.

Étape 14 · V72 Web. Après reconnexion du Samsung et actualisation du PC, la Présidence retrouve les cinq lignes dans la même leçon. Recette de cette note achevée. Suite : premier quiz de cette leçon sur A12 puis comparaison du résultat et de la progression sur PC.

Étape 15 · Quiz du compte fictif sur Samsung A12, score 3/3 communiqué. Mention de fin et synchronisation de la progression sur PC à confirmer sans rejouer le quiz.

Étape 16 · V72 Web. La Présidence confirme le score 3/3 et la leçon comptabilisée comme terminée sur PC après actualisation. Synchronisation Samsung A12 vers PC validée pour ce quiz. App Check Web à qualifier séparément.

Étape 17 · V72 Web sur PC en navigation privée. La Présidence rapporte NH-OK et AC-WEB-OK. Adresse vérifiée, profil Apprenant confirmé et contrôle App Check Web réussi pour cette session. Groupe et mandats non contrôlés. Prochaine étape sur Chrome du Samsung A12, distincte de Play Integrity dans l’APK.

Étape 18 · V72 Web sur Samsung A12, Chrome privé. La Présidence confirme NH-OK et AC-WEB-OK. Profil Apprenant et App Check Web validés pour cette session. Play Integrity, groupe et mandats restent hors de ce contrôle.

Android V72 · Web b375dc6, construction 993d774, GitHub Actions 52479980941 réussie, artefact chiffré 18126753769. Contrôle des 48 ressources, signature de recette et empreintes après transport réussi. WAT-V72-recette.apk, variante .essai72 (72001), SHA-256 91c1e739ef1b7181a596db2aa9397303f1d062ce76e3b20c2d81eddbe3d759f4. Pilote institutionnel conservé non signé. Reprise à l’installation séparée sur A12, sans identifiants. Play Integrity reste à qualifier.

Étape 19 · La Présidence confirme l’installation de WAT Connect Pilote V72 sur Samsung A12 et l’affichage de l’accueil. Authentification dans l’APK et Play Integrity non évalués à cette étape.

Étape 20 · Samsung A12, APK V72 fermé puis rouvert en mode avion, Wi-Fi coupé. La Présidence confirme l’accès à l’accueil et à Nour Al-Hidaya hors connexion. Accès au profil hors ligne non évalué.

Étape 21 · APK V72 sur Samsung A12. La Présidence rapporte NH-OK et AC-UNKNOWN. Authentification de recette et lecture du profil Apprenant confirmées. Diagnostic Web indéterminé dans l’APK, aucun verdict Play Integrity. Reprise par la connexion normale et la consultation des progrès existants.

Étape 22 · Samsung A12, APK V72 en ligne. La Présidence confirme la connexion du compte Apprenant fictif et la récupération du score Web 3/3 avec la leçon terminée dans Progrès. Suite prévue dans Pause réflexion, lecture des cinq lignes sans modification.

Étape 23 · Samsung A12, APK V72 en ligne. La Présidence confirme la récupération des cinq lignes de la note Web dans « Pause réflexion ». Lecture hors connexion après fermeture de l’APK à qualifier.

Étape 24 · APK V72, retour D. Préparation hors connexion non confirmée. Distinguer bouton absent, absence de réaction et message après confirmation. Le code exige un service worker actif avant de mémoriser le consentement. Aucune cause attribuée à ce stade.

Étape 24 · Précision du Samsung A12 sur V72. « Cache en préparation » après confirmation, aucune inscription du consentement par ce chemin. Android V73 en construction au commit 051ce90, base Web V72 inchangée. Sept cas ciblés réussis localement. Pas de nouvel essai sur V72.

Android V73 · 051ce90, Actions 52484687265 réussie, artefact 18129412082. Seule la page Nour embarquée change à partir du Web V72. Simulation Chromium avec profil fictif et Capacitor simulé, rechargement .html et NH-READY sans service worker. APK de recette .essai73, SHA-256 1af253adeddf0505163c2555570e2a49f33245ddc656b5720510b92a95acb144. Reprise à l’étape 24 sur A12 après installation séparée et connexion du même profil fictif. Essai physique et Play Integrity en attente.

Étape 24 validée · Samsung A12, APK V73. La Présidence confirme NH-READY après préparation et rechargement. Blocage V72 levé pour ce profil. Reprise à la lecture des cinq lignes après fermeture et réouverture hors connexion, sans modification.

Étape 25 · Après NH-READY sur A12 V73, la Présidence observe le formulaire et NH-UNKNOWN au redémarrage hors connexion. Aucune perte constatée ni lecture de note confirmée. Diagnostic limité à la restauration.

Étape 25 · Android V74 candidat 4f905ae. Chromium isolé avec IndexedDB réel, appels Firebase et réseau Android simulés. Le scénario navigateur en ligne et serveur indisponible reproduit NH-UNKNOWN en V73. En V74, les deux scénarios (absence réseau Android ou lecture serveur indisponible) restituent le score 3/3 et les cinq lignes fictives. 14 cas unitaires réussis. La cause exacte sur le Samsung reste à confirmer.

Android V74 · Actions 52510390586 réussie, artefact 18141070068. APK de recette .essai74, SHA-256 34560e6fefaaca785bebdfec488277ba7fe809872038ca7a715b94a982a341aa. Module de lecture de l’état réseau embarqué, page testée identique. Installation séparée, préparer le même profil en ligne avant la reprise de l’étape 25. Web V72 et serveur inchangés.

Étape 25 · Samsung A12 V74 · NH-READY confirmé par la Présidence après préparation en ligne. Reste à vérifier la réouverture hors connexion du profil et des cinq lignes après fermeture de l’application.

Étape 25 validée · Samsung A12, APK V74. La Présidence confirme la réouverture du profil Apprenant et des cinq lignes dans Pause réflexion après fermeture en mode avion. Prochaine étape, saisie hors connexion avant synchronisation.

Étape 26 validée · Samsung A12, APK V74 en mode avion. La Présidence confirme les six lignes après ajout hors connexion et retour à la leçon depuis le parcours. Reste à vérifier la conservation de la nouvelle saisie après fermeture de l’application puis la synchronisation vers le PC.

Étape 27 validée · Samsung A12, APK V74 en mode avion. La Présidence confirme les six lignes après fermeture et réouverture de l’application, y compris la saisie hors connexion. Reste à contrôler la réception sur le PC après rétablissement du réseau.

Étape 28 validée · La Présidence confirme sur PC les six lignes de la note, dont « Test APK V74 hors connexion », après reconnexion du Samsung A12. Saisie hors connexion, conservation après fermeture et synchronisation automatique APK V74 vers Web acquises pour ce profil de recette. Suite autonome, qualifications ciblées automatisées et interventions physiques regroupées.

V75 Web · PR #354 d2970030d5d5bd369f856eb43a569da83189ff30. Actions 52516472586, 52516472540, 52516472528, 52516472521 réussies. Paquet 18141094237, SHA-256 075e2c61c395342ed0dd61b865eda1823f1ab0f978b1bda39545c172af16a5d9.
Staging 3960817b-29ed-4ad2-a79d-21d62c410c99, déploiement 23de5039-b778-4300-9120-bbfe0c227e29, retour V72 b8ea794a-1c12-44dc-a694-935520554209. Serveur V50, 31 modules et 25 liaisons conservés. Suivi mensuel Nour et cours manqués, objectifs de campagne sans mouvement, reconduction datée des indicateurs, projection budgétaire et présence par mission. Aucun essai réel. APK V74 conservé.

V75 · Réception 52517021568 réussie. Les 17 fichiers modifiés sont conformes sur les URL directes et versionnées. Aucun changement aux 31 modules serveur après publication. Prochaine intervention sur les conflits GED.

V76 Web · PR #355 2bba82f68b185e0a69509d1ac68e5b0afd0f8326. CI 52517420838 et 52517420860 réussies, artefact 18142083709 SHA-256 d15c5794d9fef64ececb7d78e40e5e17b5fa48bf93c296c10495af78becdcc70.
Staging 40c2f305-2a26-41fc-bce8-7d1db3aa3846 déploiement a84fca27-25e8-4e0d-9422-d0981ca481fd, retour V75 3960817b-29ed-4ad2-a79d-21d62c410c99. Comparaison champ par champ après déchiffrement local, choix explicite et sauvegarde séparée avec contrôle de révision. Test isolé PC/mobile scripts/recette-ged.py --comparaison réussi avec service simulé. Aucun mandat accordé. Réserve sur la qualification distante avec profils habilités.

V76 · Réception 52517832895 réussie. Les 16 ressources changées sont conformes, y compris le module de rédaction. V76 à 100 % et serveur V50 inchangé. Préparation du paquet Android b6bfbf0, page embarquée Nour identique à la V74 hors identifiant de révision.

Android V76 · 52517936797 réussie, artefact 18142517838. APK de recette séparé essai76, SHA-256 0651f391eeacab08f20e60b264f5c555d5ac5c093fc75b058e3663aa0017dacd. Pilote non signé conservé. Aucun test physique demandé. Le constat physique de l’étape 28 porte sur V74.
Reprise autonome · poursuivre le suivi des candidatures et affectations du Club et l’exploitation des justificatifs en finance. Travaux individuels Nour réservés aux mandats et sources autorisées. Réserves institutionnelles inchangées, campagnes réelles suspendues. Conservation chiffrée sur archives/cycle18-2bba82f.

Web V77 · a171393d7d19c3792d9f843276eacd0fd141f66b · PR #356 · artefact 18144457207. Missions après admission, empreinte de pièce par projet et vérification locale par le validateur. Recette isolée scripts/recette-club-finance77.cjs.
SHA-256 d6f2c82899f5ceef35198f724e7432273cae0aa8ae4bb425eba9768eba2c8a6f. Staging db86c49e-8079-4d79-89b5-c7f0ba46a16e, déploiement 2bede0a1-5127-4f2c-8e91-7a4346c60ef4, retour V76 40c2f305-2a26-41fc-bce8-7d1db3aa3846. Serveur V50 conservé. Aucun changement de droits. Transactions réelles suspendues.
Réception 52520585353 réussie après propagation de V76 vers V77. 15 ressources conformes. Suite PR #357. Conservation chiffrée prévue sur archives/cycle18-a171393.

Web V78 · 0858ff7412ee4149521b14d0388fb11cfadb30a2 · PR #357 · artefact 18144461316. Relecture des erreurs, travail personnel et projection des achats en jalon. Recette scripts/recette-suivi78.cjs.
SHA-256 baed2b066cbaa2211a6520c5cf8de32ba6f3436f059e0e95546de7b6f4d72f5e. Staging 8d391fcc-607b-439f-be81-8e8c42331c32, déploiement c552009d-aa11-4989-937c-c63312ec5a21, retour V77 db86c49e-8079-4d79-89b5-c7f0ba46a16e. Serveur V50 conservé. Aucun changement de droits. Transactions réelles suspendues.
Réception 52521135234 conforme, 16 ressources, V50 et 25 liaisons conservées. Reprise GED, préparation de réponse depuis le courrier entrant sans écrasement. Suivi enseignant à limiter aux sources mandatées. Conservation chiffrée prévue sur archives/cycle18-0858ff7.

V79 Web · PR #358 · 8275b6b1f7c6e51679814f8ec23aa9fc8a43c9fa · CI 52521481916 et 52521482006 réussies. Artefact 18143239225 · SHA-256 060cb51df73b854165621ec5cb137cac62a94ff5f6efa76016e1e7e3368811ce.
Staging f14466b9-35c9-4136-9b89-503fa7a1088d à 100 %, déploiement 7c0e755a-88a6-4e84-90cc-9039cd1c7096. Retour V78 8d391fcc-607b-439f-be81-8e8c42331c32. Serveur V50, 31 modules identiques, 25 liaisons. Aucun changement de droits.
Administration · courrier entrant déchiffré vers réponse sortante à compléter. Copie séparée, référence entrante rappelée, aucun envoi. Recette isolée scripts/recette-ged.py --reponse réussie.
Réception 52567727432 réussie · 16 ressources conformes, sonde anonyme 401, relais campagnes fermé 404. Conservation chiffrée sur archives/cycle18-8275b6b. Reprise · suivi des travaux attribués aux formateurs selon les seules sources mandatées, sans accès aux travaux privés. Campagnes réelles suspendues.

V80 Web · PR #359 · fef3b3acdf44bd7ff96bbf7a7c70e93c952495dd. CI 52571296841, 52571296880 et 52571296900. Paquet 18165991956, SHA-256 b7a4dee3c35327d603125c12002efe4510afce9236181a99c5a392162b9d148a. 16 ressources à réceptionner. Aucun déploiement V80 confirmé.
Leçons 1, 2 et 7 sur référence explicite, retour au dossier. Bilan mensuel partiel récupérable après interruption. Remises et notes privées protégées, décision dans NOUR-ACCES-FORMATEUR.md. Conserver V79 et serveur V50. Publication réservée à un mécanisme officiel authentifié. Ne pas utiliser la configuration staging statique seule.
Reprise · disponibilité 52572654581 incomplète, aucun environnement Actions staging ni session Wrangler locale disponible. V80 qualifiée en attente. Archive chiffrée archives/cycle18-fef3b3a. Suite registres V81.

V81 Web · PR #360 · bedff5424938ea7f2c2a18a6ba0648c6e98ca2a6. Artefact 18166977625, SHA-256 fa2b8de9ac418ab6968def94f769a56ebc4456f7a732b1a1a61aca233cd3010d. CI Web 52573395309, Android Web 52573395195 et Agenda/Nour 52573395452 réussies.
Recherche des écritures par fichier local et sélection des bénévoles confirmés restant à pointer. Recette scripts/recette-registres81.cjs isolée. Aucun téléversement ni pointage automatique. Attendre la réception V80 avant toute publication V81. Voir PUBLICATION.md.
CI Firestore et parcours navigateur sur émulateurs 52573395299 réussie. V80 et V81 qualifiées, non publiées. Prochaine opération · publication officielle de V80 avec authentification autorisée. Archive V81 sur archives/cycle18-bedff54.

Publication · reprise 79b231e sur codex/publication-staging. Workflow protégé c3ab5e6. Répétition GitHub 52578378042 réussie avec archives V80 et V81 et les 31 modules V50 inchangés. Ajout d’un point d’entrée Wrangler limité à la réexportation des deux symboles serveur. Cinq scénarios isolés réussis. Branche unique autorisée sur l’environnement wat-connect-staging. Attendre les deux paramètres d’environnement avant de pousser publication/ordre. Ne pas employer le déploiement statique. Réception V80 obligatoire avant V81. V79 reste le dernier point de retour confirmé.

Lot indépendant V82 · #361 · e48fbdcf7f6d9fd50e4254429c0de9d2c0300b72 · 52578978327 et 52578978278 réussies. Artefact 18167734141 · SHA-256 a2f7f2e73532529d84988de55bb2345cdec225786b0153de7fd2274cd50f3e1c. Report de quantités vérifiées dans la préparation Ramadan et Tabaski, recette fictive uniquement. Relais fermé. Candidat à programmer après réception V81. Sauvegarde archives/cycle18-e48fbdc.

Réception GitHub Actions 52621869668 · V80 f448521f-17a4-4f4c-a859-7db9385c0141 puis V81 7c6905b8-39f0-4197-83d4-d5ae631339ea à 100 %. Paquets d'origine, manifestes publics avec et sans révision, sondes 401 et 404. Retour V79 exécuté sur réception incomplète lors de 52621102714. Client de réception identifié depuis a67190b. Les 31 modules V50 sont conservés avec un adaptateur de chargement et 25 liaisons. V81 devient la référence pour V82.

V82 reçue à 100 % · 52622338480 · e27b5df8-40c8-423c-b9c7-975d9e875f33 · 16 ressources avec et sans révision, sondes 401/404. Retour V81 7c6905b8-39f0-4197-83d4-d5ae631339ea. Aucun relais de transaction activé. Reprise métier sur e48fbdcf7f6d9fd50e4254429c0de9d2c0300b72, chaîne de publication sur codex/publication-staging. Prochaine étape indépendante · rapprochement des écarts de stock et des justificatifs de retours dans la préparation de campagne. Maintenir les dossiers privés Nour hors accès sans mandat.

V83 · PR #362 · b548c4dc0800b9bd8d75064857939d2e7b76036d · CI 52623713002 et 52623712883. Artefact 18188916023, SHA-256 fb71a395e09cbc2265843053ccdc56949d89f2612c02493ab8d5a92ee57ca512. Manifeste GitHub 52624034854. Calcul physique et documentaire indépendant, bordereau local et jalon réservé aux gestionnaires. Relais suspendu.

V83 reçue à 100 % · 52624130584 · 02ede893-8a5b-41f7-946d-5fdcc4a6b242 · 16 ressources, sondes 401/404. Retour V82 e27b5df8-40c8-423c-b9c7-975d9e875f33. Reprise sur b548c4d · associer les réceptions et sorties aux justificatifs et au suivi des bénéficiaires sans ouvrir le relais. Le constat rapproche des quantités déclarées, sans certifier les originaux. Rappel de renouvellement programmé le 8 mars 2027.

V84 · PR #363 · Rapprochement des dossiers Ramadan et Tabaski et indicateurs · 66696f163b9045e4af145e500021b0d87652d71c · CI 52626485452 et 52626485455. Paquet 18187224778 · SHA-256 bfd04d7433530d9768a58d6bb175fbd6fae40f77e8f8620064ca4a649a6bdae2.
V84 reçue à 100 % · 52626671841 · e8c9e2dd-c9b4-4115-9284-eec3d92eb20f. Retour V83 02ede893-8a5b-41f7-946d-5fdcc4a6b242. Sondes 401 et 404. Dossier interne par bordereau, une pièce d’achat unique dans les dépenses validées du projet, un bon de réception et un CSV de distributions à références anonymes. Aucun décompte de personnes uniques entre dossiers.

V85 · PR #364 · Nour · programmer une reprise depuis le bilan individuel · 08e8db3f00ad0a6f2cd19324dac42d4fc57166e5 · CI 52626871072 et 52626870981 et 52626871097. Paquet 18190485029 · SHA-256 f57643f9cbf3ede63ab24dd858929e0241e8f29b5b377833656d944eb94fb9ab.
V85 reçue à 100 % · 52627047371 · 34c6e4e9-6cf0-4ae9-b427-c04be520a015. Retour V84 e8c9e2dd-c9b4-4115-9284-eec3d92eb20f. Sondes 401 et 404. Reprise métier 08e8db3 · prochain travail sur le contrôle des réemplois de pièces entre dossiers distincts, sans exposer les originaux ni activer le relais. Nour conserve les droits existants et les leçons visées uniquement.

V86 · PR #365 · Contrôle des pièces communes et du rapprochement financier · a7123625746001f7c04ff8ae53f704e60a5434c3 · CI 52627994127 et 52627994126. Paquet 18189916849 · SHA-256 abcee9c76e577a3bea072ba6ba39030b4e279ed5b1ac2d1a8602642b7dc01685.

V86 · #365 · réception 52628151396 à 100 % · 4a4a21b6-0a3a-4546-939c-5f77b2b5cf5a. Retour V85 34c6e4e9-6cf0-4ae9-b427-c04be520a015. Sondes 401 et 404. Les comparaisons locales sont limitées aux exports sélectionnés. Voir qualification/historique pour les décisions issues des 131 lignes du cycle 13.

V87 · PR #366 · Rapprochement du courrier chiffré avec son original · f15e70e708e971ff7bac5937adb82600a1358c11 · CI 52628435371 et 52628435339. Paquet 18188534004 · SHA-256 d369ab81ef027324a20b96a86e5b947cce05cfd874b1c03b3b54499adc4cbd82.

V87 · #366 · réception 52628611867 à 100 % · 69cf6f28-a716-4c1a-9dbb-634ea2bef16c. Retour V86 4a4a21b6-0a3a-4546-939c-5f77b2b5cf5a. Courrier chiffré, comparaison locale des originaux. Aucun envoi ni archivage officiel.

V88 · PR #367 · Rapprocher présences et distributions par activité réalisée · b0bf4d91c0ae305697963112a6b1a02627b65a85 · CI 52628938453 et 52628938554. Paquet 18190586224 · SHA-256 bf443089672cd5a0b434a8c40583b98241bc91515b3112087056b98e472d890b.

V88 · #367 · réception 52629121919 à 100 % · 7d336209-6dd7-47cf-b152-f7256ab810fd. Retour V87 69cf6f28-a716-4c1a-9dbb-634ea2bef16c. Comparaison des présences et distributions par activité réalisée. Registre des affectations Club facultatif et soumis à son propre mandat.

V89 · PR #368 · Suivi Nour des présences après un cours manqué · 850d2900a92b7f6ff34782ce56c4dde9a2f7d865 · CI 52629244559 et 52629244596 et 52629244605. Paquet 18191150997 · SHA-256 3d80580c9e8f54873e9cf6c174b9666638519431e856e677126fedc1bd85ef8d.

V89 reçue à 100 % · 52629456607 · 9d7645a3-0613-4af6-8480-2736cedf1d4e · retour V88 7d336209-6dd7-47cf-b152-f7256ab810fd · 31 modules et 25 liaisons conservés · sondes 401 et 404. Base métier 850d2900a92b7f6ff34782ce56c4dde9a2f7d865. Les rapprochements Nour portent sur les présences chargées et les références visées. Prochaine reprise · contrôle de versions des PV #188 et #191 puis rattachement des pièces de partenariat selon mandat. Voir qualification/historique. Aucun droit de signature, de publication institutionnelle ou de transaction accordé.

V90 · #369 · 28ba780e52e880a5052af31996febad0f362a089 · CI 52668114506 et 52668114541. Paquet 18207335219 · SHA-256 44f45e4d0a6ccb8f9697630038ae236653ad19499f90f3056335b50f29cc11ef. Voir qualification/historique/PIECES.md.
V90 reçue à 100 % · 52668288069 · 043261f4-0e80-4fdf-b92b-361088a54d05 · retour V89 9d7645a3-0613-4af6-8480-2736cedf1d4e. Sondes 401 et 404. Serveur V50, 31 modules et 25 liaisons préservés. Reprise métier 28ba780 · poursuivre #194, relier uniquement les références de décisions déjà visibles au suivi des PV, sans signer ni exécuter.

V91 · #370 · 6971effc715b1701674350f9beaad98a9ba5afee · CI 52668763179 et 52668763186. Paquet 18206776920 · SHA-256 0101564cc7fedf356d488f0ae9f349d681c5419f23a5a32d3da4aa40bd0e9769. Consultation des citations [DEC:référence] dans les copies de PV sous mandat institutionnel.
V91 reçue à 100 % · 52668921802 · 71d253ad-1fab-46cc-a5e6-33b83bbbffb8 · retour V90 043261f4-0e80-4fdf-b92b-361088a54d05. Sondes 401/404. Reprise métier 6971eff sur codex/cycle18-decisions91. Pour la suite, traiter le rapprochement des reçus d’admission assistée Nour #183 et #212 à partir des preuves existantes, sous les seuls mandats disponibles. Aucune activation de campagne.

V92 · #371 · 0528770a31ca52e7f12c48f1fcc3bfbbf14c7e97 · CI 52669992375, 52669992373 et 52669992386. Paquet 18207036943 · SHA-256 787ce04f5d909954fccc0b97fcc47ad3c57682224c438a034cfabae546069e83.
V92 reçue à 100 % · 52670209899 · 391568f9-30b8-45f4-899e-8e0fccbc8e5c · retour V91 71d253ad-1fab-46cc-a5e6-33b83bbbffb8. Sondes 401/404. Reprise métier 0528770 codex/cycle18-recus92. Voir historique/RECUS.md et #226 dans historique/README.md. Suite ciblée #252 et #153, distinguer le recalcul de clôture sur émulateur du contrôle disponible en lecture. Aucune clôture réelle.
Finance #252 · Ajouts retrouvés dans les six fichiers du correctif. Le recalcul du registre est limité à l’émulateur et finance.html suspend les deux clôtures. #153 reste ouverte. Suite · traiter les écarts de lecture du registre financier sous mandat sans exposer la transaction de clôture.

V93 · #372 · c910789aef01b290be7bd0be7cb9aaae71a0a8b5 · CI 52671479580, 52671479548 et 52671479610. Paquet 18208420659 · SHA-256 68c998c36ab473fdf1a78d162f3b708ff2cfcbcb853fdc3bbac67539525dbdbc.
V93 reçue à 100 % · 52671793826 · 6947f2e8-d944-4d16-a1fc-faa06e0945ec · retour V92 391568f9-30b8-45f4-899e-8e0fccbc8e5c. Sondes 401/404. Reprise métier c910789 codex/cycle18-controle93. Voir historique/FINANCE93.md. Suite ciblée · relier les écarts de rapprochement aux mouvements datés, puis poursuivre la reprise hors ligne Nour à partir de #109. Clôtures et transactions réelles suspendues.

V94 · #373 · ca05f5d7f8c18a72a55fae9af5e6d0fb742bcd31 · CI 52672635311, 52672635370 et 52672635302. Paquet 18207587892 · SHA-256 a4f5e905e58458e9e17486bfdaa5beffbf690a0fcb59863f10e14ecbbd0590e7.
V94 reçue à 100 % · 52672987524 · 5f1892cb-dc38-4433-a78e-9c046a51c15b · retour V93 6947f2e8-d944-4d16-a1fc-faa06e0945ec. Sondes 401/404. Reprise métier ca05f5d codex/cycle18-journal94. Voir historique/JOURNAL94.md. Suite · examiner le lien entre les pièces de transfert, les projets et les registres autorisés à partir des références disponibles. Aucune clôture ni transaction réelle.

V95 · #373 · 82a7791cbe53e9440e60e4534b8ae4d8771e1cb6 · CI 52710112553, 52710112646 et 52710112568. Paquet 18223548751 · SHA-256 dbf2f66241fceff1c4b66c64b3a964020fa2d19e6d6d6e01d02c9ad793e38ab1.
V95 reçue à 100 % · 52710427356 · 9d97c12c-9632-4116-b29d-5b4c75378966 · retour V94 5f1892cb-dc38-4433-a78e-9c046a51c15b. Sondes 401/404. Reprise métier 82a7791 sur codex/cycle18-journal94, PR #373 commune V94 et V95. Voir historique/ESPACES95.md. Suite · rapprocher conventions de partenariat et décisions citées avec les projets visibles. Aucun transfert réel, aucune clôture.

V96 · #374 · afcb9b5df56ef0a1ca35e85c66142b5a33b7ef4b · CI 52715137016, 52715137026 et 52715137020. Paquet 18225931633 · SHA-256 47f1b9d345f85b91ab4c12eb5fd53051940d18919d389e591f71064a893c9873.
V96 reçue à 100 % · 52715486399 · 75407e0e-b736-459e-9d15-0eadb5236496 · retour V95 9d97c12c-9632-4116-b29d-5b4c75378966. Sondes 401/404. Reprise métier afcb9b5 sur codex/cycle18-tresorerie96. Registre permanent [FINANCE.md](FINANCE.md). Régime non décidé, aucune clôture ou transaction réelle.

V97 · #375 · e492d0b318c188105322f2be2f235b90ba6acac3 · CI 52716647926, 52716648031 et 52716647921. Paquet 18226577645 · SHA-256 511bbd18df99f857acbd0fd3ade81826e57ecc5184ac58c73c93347ebc201f84.
V97 reçue à 100 % · 52717030422 · 376e9eaf-7262-44a7-a8ce-677fdbec40ac · retour V96 75407e0e-b736-459e-9d15-0eadb5236496. Lecture de travail sans imputation officielle.

V98 · #376 · 7fdb1354657644d531649137b3a626a6b2295f3b · CI 52717044738, 52717044727. Paquet 18225269489 · SHA-256 d12e2589bf5dd027305a7157a8a28adad748896f381af1379b15dd631f34152e.
V98 reçue à 100 % · 52717333836 · 03b6596c-e640-4a90-ae2b-8985195a1242 · retour V97 376e9eaf-7262-44a7-a8ce-677fdbec40ac. Accès aux projets cités et aux décisions depuis les conventions chiffrées. Reprise 7fdb135 sur codex/cycle18-conventions98.

V99 · #377 · ea53dcfb17749cdb248dea65acef82e01ad39c43 · CI 52717828245, 52717828100 et 52717828119. Paquet 18226567572 · SHA-256 e7a731e923887d75a6751cff172c640750ee1fe113a73984b063a6cd10b6188b.
V99 reçue à 100 % · 52718150220 · 11c47312-de75-44a7-822a-269b008aac39 · retour V98 03b6596c-e640-4a90-ae2b-8985195a1242. Sondes 401/404. Reprise métier ea53dcf sur codex/cycle18-controle99. Guide et OpenAPI reçus, exploitation en cours.

V100 · #378 · 1b41803bc66f10d6c4de717ecf3a4b8a6829594d · CI 52759027360, 52759027400 et 52759027585. Paquet 18243949196 · SHA-256 f07ff46923ede70f113e7d377252921f3a7c4496eb8483a1521aac0875234f9b.
V100 reçue à 100 % · 52759413890 · 44dd4abf-a8f9-44e0-af04-aded0220cf1d · retour V99 11c47312-de75-44a7-822a-269b008aac39. Sondes 401/404. Reprise métier 1b41803 sur codex/cycle18-guide100.

V101 · #379 · 31838630bd637d11f482e50814c03e89dec407b5 · CI 52759713024, 52759713033 et 52759713067. Paquet 18243508659 · SHA-256 b4c19d2e67cfa848428678c313de2e1a224200924f2240d6d609fb993e2c2423.
V101 reçue à 100 % · 52760069302 · 959a502b-b885-4f95-a956-be60e1bf4aac · retour V100 44dd4abf-a8f9-44e0-af04-aded0220cf1d. Sondes 401/404. Reprise métier 3183863 sur codex/cycle18-dons101.

V102 · #380 · 658e012a210a1f21d2c8024c790cdc060a0d7463 · CI 52763102107, 52763102161, 52763102106. Paquet 18246880023 · SHA-256 0c195ce4d1a199cd79a3b0290beeb341d9e05b97bb0b5e643a3d81641358dc2e.
V102 reçue à 100 % · 52763492754 · 4aa90db6-35bb-4470-b588-888fdc650232 · retour V101 959a502b-b885-4f95-a956-be60e1bf4aac. Sondes 401/404. Reprise métier 658e012 sur codex/cycle18-sycebnl102.

V103 · #381 · b63fb33e9c7d4f373e31a30c587a24008793a41f · CI 52763973082, 52763973119, 52763973086. Paquet 18246109359 · SHA-256 972529db3ece1cd1546c8f38b8a0162de2c48611dc985fec1429283195bf180d.
V103 reçue à 100 % · 52764323671 · c4a47177-d932-47ed-ba25-831d12f3b75d · retour V102 4aa90db6-35bb-4470-b588-888fdc650232. Sondes 401/404. Reprise métier b63fb33 sur codex/cycle18-achats103.

V104 · #382 · 60d69ca83213c86fb6fb4a5df0c05c4814dc3b93 · CI 52764219499, 52764219482, 52764219392. Paquet 18245942720 · SHA-256 bbd7053a1bb87610b72fa178abddde4a8be5a09a283e5da4b64f04a98fd3d26e.
V104 · arrêt 52764661576 avant activation. État seul 52764848792 · base V103 et candidat inactif unique 6cccf36f-3f4b-4ab8-beb3-c0ed3eafaef4 confirmés. Reprise par référence sans téléversement.
V104 reçue à 100 % · 52764983193 · 6cccf36f-3f4b-4ab8-beb3-c0ed3eafaef4 · retour V103 c4a47177-d932-47ed-ba25-831d12f3b75d. Sondes 401/404. Reprise métier 60d69ca83213c86fb6fb4a5df0c05c4814dc3b93 sur codex/cycle18-reprise104. V50 inchangé. Suite financière · rapprochement des engagements non payés, contrôle des ouvertures et ventilation des pièces multiples. Conserver les visas et la suspension des transactions.

V105 · #383 · 2328098b9aecab145abea646ad88cf1b5ab0d9e7 · CI 52767468585, 52767468703, 52767468506. Paquet 18246944035 · SHA-256 a6c0bd25a07191b2be637a20f08cf9141305b652dbc774e74447bb7f7ea55269.
V105 reçue à 100 % · 52811325261 · 12dbc524-ef47-4c63-9d6f-eb506fc01656 · retour V104 6cccf36f-3f4b-4ab8-beb3-c0ed3eafaef4. Sondes 401/404. Reprise métier 2328098 sur codex/cycle18-engagements105.

V106 · #384 · 4bb80d6a48b48ad502c68b281e21df5c8c8c50de · CI 52767474837, 52767473689, 52767474799. Paquet 18247634096 · SHA-256 efff98c137f3b425b75615ef9658411f292fcb06cb712d655144b456f05d75b7.
V106 reçue à 100 % · 52811854008 · 78413a43-ccec-445c-b6f1-676ae4a22e46 · retour V105 12dbc524-ef47-4c63-9d6f-eb506fc01656. Sondes 401/404. Reprise métier 4bb80d6 sur codex/cycle18-ventilation106.

V107 · #385 · 3b94794a76015d820e077ced07202b015dbe0f75 · CI 52811761179, 52811761087, 52811761116. Paquet 18265503384 · SHA-256 555fe11ee1890bbf8cdc95a195482851e02f15e4371bcd06cdc3996b59fba034.
V107 reçue à 100 % · 52812227409 · 9fbfe776-6891-46b2-ab78-f1687759c2a8 · retour V106 78413a43-ccec-445c-b6f1-676ae4a22e46. Sondes 401/404. Reprise métier 3b94794 sur codex/cycle18-dossier107.

V108 · #386 · 7ff66419d8896e131e078e1de04929f2a6bc7df0 · CI 52812172718, 52812172134, 52812172107. Paquet 18266921423 · SHA-256 b44128cc4c2ea8887b2aa8b10db00da9a017f5ddc87951c75a06a629110cf06f.
V108 reçue à 100 % · 52812630757 · c15d010c-f57f-44f4-84fd-94e598e1f75f · retour V107 9fbfe776-6891-46b2-ab78-f1687759c2a8. Sondes 401/404. Reprise métier 7ff6641 sur codex/cycle18-lettrage108.
Pilote Android non signé · 52812218319 · artefact 18265504069. Prochaine étape · continuité des imputations entre deux exercices et rapprochement de pièces ventilées, sans clôture ni activation distante.

V109 · #386 · d2ab6490d72d3d265b4b0747b1d13d2875d6de6f · CI 52815407589, 52815407603, 52815407669. Paquet 18268361134 · SHA-256 0187c939112bb482329d3815019b37caa31c848efee7f25acdc2402f9277121c.
V109 reçue à 100 % · 52815757543 · 137acfc9-2dad-4838-852d-e238a95ef8da · retour V108 c15d010c-f57f-44f4-84fd-94e598e1f75f. Sondes 401/404. Reprise métier d2ab649 sur codex/cycle18-lettrage108.

V110 · #387 · 5c10adb4e2c2ccdebd04845c000ef3c72b54065e · CI 52816137929, 52816137852, 52816137816. Paquet 18268381013 · SHA-256 da054fa8e1051f2f3b447df81194d138f847404bfe5d98066e02d2784baf2d84.
V110 reçue à 100 % · 52816488739 · 57b5435b-f0d0-4e33-ba15-0cd5c87320c8 · retour V109 137acfc9-2dad-4838-852d-e238a95ef8da. Sondes 401/404. Reprise métier 5c10adb sur codex/cycle18-continuite110.

V111 · #389 · 9cd0f28431f7efa871d84e7bee144ef9ef0eb635 · CI 52818115245, 52818115222, 52818115299. Paquet 18268972550 · SHA-256 95f62a83dbc7da5d367c8e7fd5a8baef4122cc3f7a2f73e8a55eb51edd5480d3.
V111 reçue à 100 % · 52818514221 · 6a89ab62-4335-411f-9e19-296ac1b7ee19 · retour V110 57b5435b-f0d0-4e33-ba15-0cd5c87320c8. Sondes 401/404. Reprise métier 9cd0f28 sur codex/cycle18-coffre112.

V112 · #390 · 261db394971717f57de13cb597ea70e8ab2122f5 · CI 52819469147, 52819469144, 52819469130. Paquet 18270150696 · SHA-256 9f3dba6a862a106e616bf60568a26beaa4f7ac596df9725ad6dc6512af5d31f6.
V112 reçue à 100 % · 52819922892 · e9cb2aa4-a1c4-40f5-a992-606670c56692 · retour V111 6a89ab62-4335-411f-9e19-296ac1b7ee19. Sondes 401/404. Reprise métier 261db39 sur codex/cycle18-versions112.

V113 · #391 · 1fd4d9769ba5413a4ee7051babd0e4ccc23dfd37 · CI 52819842477, 52819842484, 52819842634, 52819842487. Paquet 18268878097 · SHA-256 bd57ec640763fdf8a7a15ad4df160e4a0a3694ea06dd24879faf5923856d11c8.
V113 reçue à 100 % · 52861056574 · 53029b64-8ccc-40ae-8519-631e8f8984a2 · retour V112 e9cb2aa4-a1c4-40f5-a992-606670c56692. Sondes 401/404. Reprise métier 1fd4d97 sur codex/cycle18-retour113.
Après V113 · stockage simulé qualifié avec qualification/synchro-finance113.mjs, hors paquet Web. Reprise sur disque qualifiée dans le banc SQLite. Prochaine étape, file de reprise navigateur isolée et arbitrage explicite des versions concurrentes. Aucun déploiement serveur ni changement de règles.

V114 · #392 · 0fc1751107e0bba9ea725b8b57a1411019f8f11e · CI 52865082816, 52865082849, 52865082813. Paquet 18288542015 · SHA-256 7304a99d5d28560da14ab180f9da46fd8cef3643a0b1b429517123b7d3cf63d2.
V114 reçue à 100 % · 52865438190 · 7205b129-c373-4a16-b864-736543b11a97 · retour V113 53029b64-8ccc-40ae-8519-631e8f8984a2. Sondes 401/404. Reprise métier 0fc1751 sur codex/cycle18-file114.

V115 · #393 · dedec7181e71976c556ff4d90576606f65b9e5c1 · CI 52865475949, 52865475872, 52865475893, 52865475856, 52865475912. Paquet 18288004342 · SHA-256 cc39dac6c742af130c3a90e0ad1632b3c9360c76291e1f085518b253aba68ebe.
V115 reçue à 100 % · 52865807892 · 19c8166b-3750-4e92-9318-64f5a5380a75 · retour V114 7205b129-c373-4a16-b864-736543b11a97. Sondes 401/404. Reprise métier dedec71 sur codex/cycle18-rattrapage115.

V116 · #394 · 5dfe64383a633a873a2e468821fe8f3a5d11e71a · CI 52865699634, 52865699640, 52865699688. Paquet 18289081282 · SHA-256 b0634e319c4ed1f128dd9c8061ecd99ff50ccae4d7e9b73c8d88ae6f87b9d373.
V116 reçue à 100 % · 52866018490 · 4b69224a-2c7c-4496-95ca-a824900a3b34 · retour V115 19c8166b-3750-4e92-9318-64f5a5380a75. Sondes 401/404. Reprise métier 5dfe643 sur codex/cycle18-analytique116.

V117 · #395 · bbf5c857f7e5f125e01fca42622befbe77525b50 · CI 52866129540, 52866129352, 52866129533. Paquet 18289455457 · SHA-256 623260529f3b905e6386b165e419cad495b193ee13b1bb50e8dca4ae7f02a437.
V117 reçue à 100 % · 52866427596 · 6494b9b2-24cf-4b51-80a8-35478330de4d · retour V116 4b69224a-2c7c-4496-95ca-a824900a3b34. Sondes 401/404. Reprise métier bbf5c85 sur codex/cycle18-revision117.

V118 · #396 · 44e692a3685421fa9bf3d9d68cd0fba265b6477a · CI 52868383568, 52868383466, 52868383511. Paquet 18290021492 · SHA-256 a387954a685bebe62d2582da41f06b3c23b08154bc62a30b83cd288a1a5e508b.
V118 reçue à 100 % · 52868702848 · dbb095c0-a186-42e8-b018-71673c1dc526 · retour V117 6494b9b2-24cf-4b51-80a8-35478330de4d. Sondes 401/404. Reprise métier 44e692a sur codex/cycle18-conflits118.

V119 · #397 · 39e29c1c93c41efb7f4e2eeacc9a6a2be25f660a · CI 52869051235, 52869051240, 52869051259, 52869051264. Paquet 18289283373 · SHA-256 bd3f85d1fdd57b9475c4037b8cf1d321737f0f1c01c72e9ce32a5e0f71d6e4a4.
V119 reçue à 100 % · 52869355856 · e14a7006-c39c-4636-8990-008291a3c0e7 · retour V118 dbb095c0-a186-42e8-b018-71673c1dc526. Sondes 401/404. Reprise métier 39e29c1 sur codex/cycle18-mandats119.

V120 · #398 · 81302387d08ff84aae2ed0cf4d6c3b29580bdb26 · CI 52869457685, 52869457732, 52869457776. Paquet 18289497800 · SHA-256 c9b9ec8517715132edec3b1362a3ca37cbbe5095ffedaa41463c151c12f03435.
V120 reçue à 100 % · 52869762554 · aaefc721-4049-4101-b99a-ca3e303dde06 · retour V119 e14a7006-c39c-4636-8990-008291a3c0e7. Sondes 401/404. Reprise métier 8130238 sur codex/cycle18-smt120.

[Registre opérationnel R01–R07](RESERVES.md) · [Dossier unique Présidence](PRESIDENCE.md) · suite R01, associer les originaux aux révisions fictives. Pilote V119 non signé et prévol C8 local.

V121 · #399 · 47a04166e08b4442eabae071b82b366e8694f03b · CI 52871393679, 52871393409, 52871393445. Paquet 18289953971 · SHA-256 dba217d6a7033ec26e29dac887cbba08807f096aacef5944e5bf27bbe7a3c443.
V121 reçue à 100 % · 52871704188 · 017682af-eb58-4573-8da0-dbc347577ef5 · retour V120 aaefc721-4049-4101-b99a-ca3e303dde06. Sondes 401/404. Reprise métier 47a0416 sur codex/cycle18-originaux121.

V122 · #400 · 1f0f63902121468530c6d3cfbe9c268e30137a57 · CI 52905951791, 52905951792, 52905951851. Paquet 18306260047 · SHA-256 1148c8ddc5df39529d5a808e27bc4a7956dbbd60fb6c40b811993db86cf59576.
V122 reçue à 100 % · 52906278886 · 602ae6bf-d994-4607-aca7-2c3e9d4d1948 · retour V121 017682af-eb58-4573-8da0-dbc347577ef5. Sondes 401/404. Reprise métier 1f0f639 sur codex/cycle18-inventaire122.

V123 · #401 · 1fa64b12eb253c61d30ca8a3b83a0a2e195926d0 · CI 52905954978, 52905954950, 52905954942. Paquet 18304873205 · SHA-256 afad893b7cbfdb54eaa09f19a9d93c033a724aae7f23ac4208bc585e958242f9.
V123 reçue à 100 % · 52906539658 · 3963b6e4-9697-40b2-a469-dda5eee18218 · retour V122 602ae6bf-d994-4607-aca7-2c3e9d4d1948. Sondes 401/404. Reprise métier 1fa64b1 sur codex/cycle18-bilan123.

V124 · #402 · 162867b24404e4356eb600916833e8fa39771eca · CI 52906495021, 52906495097, 52906495042. Paquet 18305721623 · SHA-256 316085e78f5595da1c19b6b1eea8a1dc4e64fc6510f4d92ad12b7dca134ee2e1.
V124 reçue à 100 % · 52906832799 · fd29aef1-9889-4433-baf2-335e5bb2b67d · retour V123 3963b6e4-9697-40b2-a469-dda5eee18218. Sondes 401/404. Reprise métier 162867b sur codex/cycle18-notes124.

## Capacité après V124

Les copies de travail de 59 dépôts d’archives sont réduites au manifeste. Le script [espace-archives.py](espace-archives.py) exige le même commit sur GitHub, un dépôt propre et le même SHA-256 sur disque et dans Git. Les objets Git locaux restent intacts. Pour réafficher une copie dans son dépôt, utiliser `git sparse-checkout disable`. Aucun secret nécessaire à cette opération.

Depuis le dossier parent de controle68, lancer `python3 controle68/qualification/espace-archives.py` pour estimer, puis ajouter `--appliquer` après sauvegarde. Ne pas toucher aux dépôts divergents. Construire sur Actions. Avant chaque lot, mesurer le disque et conserver une marge pour le paquet, la sauvegarde et les fichiers temporaires. Si la marge devient insuffisante, ouvrir un nouvel espace depuis le dernier point de REPRISE et le commit métier associé. Conserver l’ancien espace tant que tous les fichiers uniques ne sont pas repris. Ne transférer aucune clé privée vers un espace partagé.

V125 · #403 · 6d094a2c10597ddf4479a6392e029c9528ffe369 · CI 52908074031, 52908074015, 52908074020. Paquet 18305553284 · SHA-256 508554c7547daab84f349f50ae0581ee1b5ef8885c7ac36934c6eb5af940cc09.
V125 reçue à 100 % · 52908395572 · ede6b925-d396-43d4-8825-929da2267b0b · retour V124 fd29aef1-9889-4433-baf2-335e5bb2b67d. Sondes 401/404. Reprise métier 6d094a2 sur codex/cycle18-patrimoine125.

V126 · #404 · 1f157c080f6b5b811234b64ad55bb5a2fb26403a · CI 52908297396, 52908297429, 52908297381. Paquet 18307055196 · SHA-256 8ce64ca318912cb99fd2cfcbf81309389ac3c0d7a9073b7fa8289fc62bdc20d2.
V126 reçue à 100 % · 52908651516 · d8b99eb3-aebd-4de7-bb46-6cff01a73e26 · retour V125 ede6b925-d396-43d4-8825-929da2267b0b. Sondes 401/404. Reprise métier 1f157c0 sur codex/cycle18-echeances126.

V127 · #405 · 3eace0b34c310ea87e34f5bcc61c813623ff2ae9 · CI 52908701485, 52908701479, 52908701467, 52908701465, 52908701480. Paquet 18306397284 · SHA-256 79a6219bb1984c95e069cd9f37ccf1f8e7b651dccce180b55b7148d3c4f80248.
V127 reçue à 100 % · 52908929865 · b48ac8e9-7aca-4a16-81c1-d5ba275dde97 · retour V126 d8b99eb3-aebd-4de7-bb46-6cff01a73e26. Sondes 401/404. Reprise métier 3eace0b sur codex/cycle18-remises127.

V128 · #406 · 1ad7497454b48d6c2445576c8112f2e482524c2f · CI 52908963540, 52908963431. Paquet 18307370446 · SHA-256 e77b246af67138ddc64f3ae26a17156ada1b235500ca88f6836972f8a1beda4b.
V128 reçue à 100 % · 52909162634 · d0d1e681-a13d-4536-bbd4-d12543404c5b · retour V127 b48ac8e9-7aca-4a16-81c1-d5ba275dde97. Sondes 401/404. Reprise métier 1ad7497 sur codex/cycle18-campagnes128.

V129 · #407 · 31dd48f31d00c74d19b038ab97f49d6dc0c8680c · CI 52909773221, 52909773208, 52909773175. Paquet 18307191604 · SHA-256 072852397cd2a7d37e56b2ebdcc23d711e32b24f2eba0f226d8c733ac54fc1d6.

Capacité Cloud • Favoriser les constructions Actions. Depuis cycle18, lancer python3 controle68/qualification/espace-archives.py en lecture puis avec --appliquer uniquement sur les duplications vérifiées. Ne pas supprimer de dépôt, de clé ni de sauvegarde. Pour rematérialiser une copie chiffrée, git sparse-checkout disable dans son dépôt après contrôle de capacité. Chaque archive vérifiée garde ses objets Git et son manifeste.
V129 reçue à 100 % · 52910069026 · 7c947fca-3b38-48c8-b288-8673a6368425 · retour V128 d0d1e681-a13d-4536-bbd4-d12543404c5b. Sondes 401/404. Reprise métier 31dd48f sur codex/cycle18-revision129.

V130 · #408 · 2d3c8575acdfb5892bacad4c3042eebbee638f9f · CI [52911166914, 52911166902, 52911166910]. Paquet 18308265900 · SHA-256 08c4d0b0fbf5f8f207b4b6cddb3d4342f262d8a1c3379cd3d3b588198df4f46e.
V130 reçue à 100 % · 52944611459 · 43adb695-ec0d-4950-84b3-9a1cce1ed315 · retour V129 7c947fca-3b38-48c8-b288-8673a6368425. Reprise métier 2d3c8575acdfb5892bacad4c3042eebbee638f9f sur codex/cycle18-flux130.

V131 · #409 · 0ca6493bc05759d16f82ae0da1a7cecbd104ebe3 · CI [52944949796, 52944949823, 52944949822]. Paquet 18321296959 · SHA-256 4cbf4f5cd3346857c65c46c066bebb9c24afc34559b0f3268f63a3c78eeae2b2.
V131 reçue à 100 % · 52945290630 · c24a2ac6-ed60-476e-9897-9b08b6f3f52e · retour V130 43adb695-ec0d-4950-84b3-9a1cce1ed315. Reprise métier 0ca6493bc05759d16f82ae0da1a7cecbd104ebe3 sur codex/cycle18-etats131.

V132 · #410 · e27dfffea211b372c60da13394d26c7e28d24a67 · CI [52945681711, 52945681743, 52945681732, 52945681766]. Paquet 18321862880 · SHA-256 f5f9a6002813099b4a1141cf0d8ce6799710a681dbea87c4870daed8d02388ad.
V132 reçue à 100 % · 52946038751 · 57bba705-f560-452d-9efa-d96168412d4f · retour V131 c24a2ac6-ed60-476e-9897-9b08b6f3f52e. Reprise métier e27dfffea211b372c60da13394d26c7e28d24a67 sur codex/cycle18-devoirs132.

V133 · #411 · 7d3dc4054ab76b6cefc7c1144cb854697ec3953e · CI [52945859906, 52945859981]. Paquet 18320963533 · SHA-256 0edbf510b02652ceb6313d029ef7a0bdac5274986511d2f00191c096c54c3458.
V133 reçue à 100 % · 52946253189 · e00777d2-abfb-4c0d-b8a5-dc82bc7c4387 · retour V132 57bba705-f560-452d-9efa-d96168412d4f. Reprise métier 7d3dc4054ab76b6cefc7c1144cb854697ec3953e sur codex/cycle18-pieces133.

V134 · #412 · 5967fea05524a4dad96e6f73090a8112c2fb475c · CI [52946432591, 52946432498, 52946432543]. Paquet 18322057109 · SHA-256 b7d6db88208e1e5df03a825de7ef27e43e354e509adbf59a9237bce5b4796012.
V134 reçue à 100 % · 53033522981 · f2999d8b-8317-4c2d-baed-e41695e4e8b4 · retour V133 e00777d2-abfb-4c0d-b8a5-dc82bc7c4387. Reprise métier 5967fea05524a4dad96e6f73090a8112c2fb475c sur codex/cycle18-factures134.

V135 · #413 · ec5b0008e8b887d10268207287e43e061cc7a711 · CI [53054386552, 53054386567, 53054386553]. Paquet 18366887086 · SHA-256 b2131169c65ff85d2a4281f00f13c5080218a46f699a880972b2054b82457a1b.
V135 reçue à 100 % · 53063577280 · 0078d980-9c65-48aa-9506-fa980dcd208a · retour V134 f2999d8b-8317-4c2d-baed-e41695e4e8b4. Reprise métier ec5b0008e8b887d10268207287e43e061cc7a711 sur codex/cycle18-registre135.

V136 · #414 · 70dddb9f36be21efc91e1b18cdaff7bcc8963f98 · CI [53065068672, 53065068692, 53065068629, 53065068698]. Paquet 18371411509 · SHA-256 bf55bdfec506aac8758974e2bb3d8f13a40c20526059c1aad213b92192448b6b.
V136 reçue à 100 % · 53066500505 · 53ef8668-1071-449f-8596-ade152ae097c · retour V135 0078d980-9c65-48aa-9506-fa980dcd208a. Reprise métier 70dddb9f36be21efc91e1b18cdaff7bcc8963f98 sur codex/cycle18-devoirs136.

V137 · #416 · 2500338e821c9ac7b5ca2651e77686682bfda2c9 · CI [53073106978, 53073107068, 53073106980, 53073107037, 53073107012]. Paquet 18374722576 · SHA-256 732228d358a657adfc1ddadef72d10ce75bbac3d7cb574d716779bc056a3214e.
V137 reçue à 100 % · 53074331408 · e1145f7e-a67b-48db-aa91-4f1d10b35204 · retour V136 53ef8668-1071-449f-8596-ade152ae097c. Sondes 401/404. Reprise métier 2500338e821c9ac7b5ca2651e77686682bfda2c9 sur codex/cycle18-liaison137.

V138 · #417 · 6f39183cdb3d35ecfd41d78aa591678653a959fe · CI [53077371823, 53077371819, 53077371805, 53077372135, 53077371814]. Paquet 18376795649 · SHA-256 95c31a6b06d3adf30acede443f053b9129d84abffd4760c3dba2d159e5c04ceb.

### V138 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53077652609)

PR #417 · 6f39183cdb3d35ecfd41d78aa591678653a959fe · Worker d306d20c-f452-4bf4-a072-2700ffe63d4d · retour e1145f7e-a67b-48db-aa91-4f1d10b35204. Sondes 401/404. R06 · Reprise manuelle chiffrée des consignes sur navigateur de confiance, conservation logique de 24 h. Lecteur de mandats préparé côté source uniquement. Aucune activation distante.

Suite — Ventilation SN. NH-DO-01 reste conditionné au forfait, aux attestations, aux limites et à la décision.
V138 reçue à 100 % · 53077652609

V139 · #418 · ab5a3de30eec008ed1c095f83798bee1baa38a76 · CI [53099529891, 53099529895, 53099529905]. Paquet 18385219191 · SHA-256 a89bd9a2b915e933f4cf2b9e21c0354b14d8a99c320b8c79e73aefdf3d9c20e2.

### V139 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53099801990)

PR #418 · ab5a3de30eec008ed1c095f83798bee1baa38a76 · Worker 57bc4495-ba4b-4255-9b63-f699252401ff · retour d306d20c-f452-4bf4-a072-2700ffe63d4d. Sondes 401/404. R03 · Ventilation signée des comptes mixtes SN y compris soldes nuls, références et plafonds, état de travail seulement. Validation des imputations et du régime réservée.

Suite — R06 · Qualifier les plafonds NH-DO-01 et l’arrêt à échéance hors ligne.
V139 reçue à 100 % · 53099801990

V140 · #420 · 958b1249ff63e54e660f700c11a2d74f480db860 · CI [53100981058, 53100980991, 53100980984]. Paquet 18386266405 · SHA-256 396ed9becc7ea3a024338766ee99fd1a51301d09a06081259a85d18c7b015475.

### V140 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53101201495)

PR #420 · 958b1249ff63e54e660f700c11a2d74f480db860 · Worker 1a3a928a-fcff-465f-81e1-ffcec66b812f · retour 57bc4495-ba4b-4255-9b63-f699252401ff. Sondes 401/404. R05 et R07 · Bilan par lot, quantités reconstituées au constat, réserves par motif, suivi des retours et réemploi des pièces. Aucune transaction.

Suite — Annexes SN et rapprochement avec le journal. R06 lecteur privé en PR 421, sans activation.
V140 reçue à 100 % · 53101201495

V141 · #422 · ea2cc65dce9323a15ea698c7e409ac07ce145711 · CI [53101343106, 53101343060, 53101343095]. Paquet 18385707965 · SHA-256 aefd4d18ef4d3cab0f83187d54048a19ed2cd3d8341d7f8fa1eb7beedf14477f.

### V141 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53101571324)

PR #422 · ea2cc65dce9323a15ea698c7e409ac07ce145711 · Worker 592bc211-5d47-40a0-b07f-a2d43efc260f · retour 1a3a928a-fcff-465f-81e1-ffcec66b812f. Sondes 401/404. R03 · Annexes de travail SN sur soldes présentés, rapprochement des lignes ventilées par compte et mouvements de fonds par projet. Impressions et CSV disponibles. Les mouvements de comptes mixtes restent à attribuer. Aucun visa de conformité.

Suite — R05 · relier les affectations de terrain aux lots. R03 · pièces des cessions et règlements des tiers. R06 · prérequis d’attestation sur comptes fictifs et décision distincte.
V141 reçue à 100 % · 53101571324

V142 · #423 · de09d0efeefb24fea1cd54c3a3e144ea81148d08 · CI [53102506583, 53102506604, 53102506653]. Paquet 18386404423 · SHA-256 128d9077f7a97ab4e8b3402ba0e808266b3f74580bb18840b580614bb780f1e9.

### V142 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53102705827)

PR #423 · de09d0efeefb24fea1cd54c3a3e144ea81148d08 · Worker 46743498-131f-445d-8454-7f6a232b0e68 · retour 592bc211-5d47-40a0-b07f-a2d43efc260f. Sondes 401/404. R05 et R07 · Planification des bénévoles confirmés par lot et activité, lien daté sans copie du nom et contrôle séparé de la présence. Aucun mouvement de stock.

Suite — R03 · Justifier les cessions et les règlements des tiers.
V142 reçue à 100 % · 53102705827

V143 · #424 · de46699a31b6c5010f9c25faf54cce553a428ff2 · CI [53102728139, 53102728157, 53102728196]. Paquet 18386832963 · SHA-256 9404bcc2ac275f6f63c6141d89906f119f04a4bd8c2871a077116861f4e5f8d5.

### V143 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53102946786)

PR #424 · de46699a31b6c5010f9c25faf54cce553a428ff2 · Worker e85388e3-f612-49c2-a2e2-175eda65ab73 · retour 46743498-131f-445d-8454-7f6a232b0e68. Sondes 401/404. R03 · Lien de cession à la recette validée et imputée avec empreinte unique. Consultation du règlement depuis l’échéance lettrée, vérification de copie locale.

Suite — R06 · Révisions de consignes. R01 · Suivi des observations par révision.
V143 reçue à 100 % · 53102946786

V144 · #425 · 545a5ed4ce34a6c5f23eea642ac0c776aa99e365 · CI [53102984730, 53102984714, 53102984757]. Paquet 18385899663 · SHA-256 aba94c65f7dd5d82af5d8934a3fa732269b8c9eb3987a6d5f59c09fb37d26b69.

### V144 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53103137080)

PR #425 · 545a5ed4ce34a6c5f23eea642ac0c776aa99e365 · Worker cc4e627e-c6d9-4dff-ad86-0e02c84aa5f0 · retour e85388e3-f612-49c2-a2e2-175eda65ab73. Sondes 401/404. R06 · Modification locale chiffrée des consignes avec protection contre les révisions concurrentes. Conversion explicite préparée uniquement hors ligne. Pas de Durable Object lié.

Suite — R05 · Relier responsables terrain et suivi des écarts aux lots. R03 · Paiements fractionnés de cessions. R01 · Raccorder la consultation des observations au stockage de recette autorisé.
V144 reçue à 100 % · 53103137080

V145 · #426 · 0ba8d6f3f1fdc2c1e3b91d6690c77ba7e0b4a373 · CI [53104260173, 53104260195, 53104260089]. Paquet 18387920499 · SHA-256 79780534451d2016825992da0e67f9e3160e292aa50692a4644a2d6ffa3b9655.

### V145 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53104485645)

PR #426 · 0ba8d6f3f1fdc2c1e3b91d6690c77ba7e0b4a373 · Worker e71df965-3a34-498d-a876-fb91984d6b55 · retour cc4e627e-c6d9-4dff-ad86-0e02c84aa5f0. Sondes 401/404. R05 et R07 · Constat terrain des lots avec rapprochement des présences, retours et écarts. Export sans noms et synthèse des constats.

Suite — R03 · Règlements fractionnés, réponses aux observations en recette locale.
V145 reçue à 100 % · 53104485645

V146 · #427 · 9513819aa674a587451b946a1e27787e33ed155f · CI [53104400815, 53104400803, 53104400740]. Paquet 18387202413 · SHA-256 c81d7d0553313b0398096c6d4e7463ab784f1de9e15af772c3f151c849dcf888.

### V146 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53104644342)

PR #427 · 9513819aa674a587451b946a1e27787e33ed155f · Worker 591a162f-7d3f-4b4a-9ee0-3cb2f1c86669 · retour e71df965-3a34-498d-a876-fb91984d6b55. Sondes 401/404. R03 · Paiements fractionnés des cessions et suivi du reliquat. R01 et R02 · Réponses et levée des observations uniquement sur registre local.

Suite — R06 · Relecture des versions de consignes chiffrées.
V146 reçue à 100 % · 53104644342

V147 · #428 · cadc4171ecfbcba08e71430b7bece93c42e87136 · CI [53104668027, 53104668002, 53104668016]. Paquet 18387343814 · SHA-256 5c7d278bbd1eb1b4427cc7e25143a82cebb794c35af3ea0b92b241639ef44cad.
V147 reçue à 100 % · 53104819416 · 074b7f9d-7910-48af-bfdf-8aad3c268a1a · retour V146 591a162f-7d3f-4b4a-9ee0-3cb2f1c86669. Reprise métier cadc4171ecfbcba08e71430b7bece93c42e87136 sur codex/versions147. Relève confiée à Claude.

Suite — R05 · Relier responsables terrain et suivi des écarts aux lots.

V148 · #429 · 363e2f56b0e702b9946ce06483f6e7547a42935c · Claude · paquet 18397545248 · SHA-256 55819ddf1be3c7f3ceb25602ff69046bfc1f42271782181ed917bfed96c76f8c
Manifeste V148 b3422654a37ef0c4f3528afaa9f4522b3cf5cae8 · job manifest 164534399691 réussi · 20 lignes WEB-SHA256 identiques au fichier remis par la Présidence. Empreintes 93ed59af67742e9b9dbea44720aa2e35168908eb · ordre 2c93af4745e965f68b70a1c83fb2add119abd4ad.
V148 reçue à 100 % · 53133350912 · 7010ab40-c3f6-4640-81b2-f61601218f95 · retour V147 074b7f9d-7910-48af-bfdf-8aad3c268a1a. Sondes 401 et 404. Serveur V50 conservé.

V149 · #430 · 3244909069c21bbe107edec154e0ee869259f8f4 · CI [53134539772, 53134539821, 53134539765]. Paquet 18400041487 · SHA-256 1b4f65aeced77c27de2c030d9df541836a7a86434dc5b95ef9eaff77a554402b.

### V149 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53134785326)

PR #430 · 3244909069c21bbe107edec154e0ee869259f8f4 · Worker 664b556a-b065-4ec1-9d26-7aec515caea2 · retour 7010ab40-c3f6-4640-81b2-f61601218f95. Sondes 401/404. R03 · Sorties de biens et créances de cession dans les livres de travail, sans écriture de banque supplémentaire.

Suite — R05 · Relier les réponses des campagnes aux pièces justificatives.
V149 reçue à 100 % · 53134785326

V150 · #431 · 56a9889debc19e6f70d565cd0cda933ef78de2ad · CI [53134857428, 53134857357, 53134857370]. Paquet 18398334860 · SHA-256 8a2717171efc50c81d61fa11dd25b702a77bac7cb56adef4e8d1ccb5600fcd39.

### V150 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53135103261)

PR #431 · 56a9889debc19e6f70d565cd0cda933ef78de2ad · Worker 67dd678d-7793-461b-bb43-1634fcdaeac7 · retour 664b556a-b065-4ec1-9d26-7aec515caea2. Sondes 401/404. R05 et R07 · Historique des réponses, déclaration de clôture et rattachement des empreintes par lot. Mandat terrain et décision indépendante à confirmer.

Suite — R06 · Préparer la reprise privée des copies et des corrections sous mandat, sans activation distante.
V150 reçue à 100 % · 53135103261

V151 · #432 · dee6b22813c5ef0fee5f1c4d2b2e6e02414787de · CI [53135270507, 53135270530, 53135270488, 53135270634, 53135270493]. Paquet 18399991787 · SHA-256 2826b13093e12e5ea5e8d5f965bbd94881784541637e653c2caafcddbe4279f3.

### V151 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53135547399)

PR #432 · dee6b22813c5ef0fee5f1c4d2b2e6e02414787de · Worker 7143cfab-72cd-43a4-a626-5e63bc1b3124 · retour 67dd678d-7793-461b-bb43-1634fcdaeac7. Sondes 401/404. R06 · Code publié, reprise des copies et corrections qualifiée en navigateur isolé. Remises distantes fermées. R01 et R02 · file de corrections locale b0a605e.

Suite — R05 · Rapprocher les responsabilités terrain des mandats vérifiés et des décisions de régularisation. R03 · Soldes individuels et encaissements interexercices. R06 · Nettoyage des brouillons expirés hors contexte.
V151 reçue à 100 % · 53135547399

V152 · #433 · f6513c41173355963a73432d9082e0d0dcb3ba26 · CI [53136643439, 53136643576, 53136643470]. Paquet 18399339311 · SHA-256 c74b8ad738e1cf4a0f2a9f44fe6362a62fd6472b9f4e77b648ad3841cc284459.

### V152 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53136857364)

PR #433 · f6513c41173355963a73432d9082e0d0dcb3ba26 · Worker bfa2aace-6229-4c56-b894-48c2cdf942e8 · retour 7143cfab-72cd-43a4-a626-5e63bc1b3124. Sondes 401/404. R05 · Avis distinct par réponse et preuve. Contrôle des mandats préparé côté privé, aucun visa.

Suite — R03 · Suivi individuel des règlements interexercices.
V152 reçue à 100 % · 53136857364

V153 · #434 · 66fae075b7beabea4925e2e23bdfc5b1861a68e7 · CI [53136842699, 53136842634, 53136842632]. Paquet 18401245020 · SHA-256 8e2d085508893085dd0a3c1187e44dfcdad629720281b79b67e54fb3a8090d79.

### V153 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53137035774)

PR #434 · 66fae075b7beabea4925e2e23bdfc5b1861a68e7 · Worker feed4ec5-5d07-48fc-a505-6f0c74f06f5a · retour bfa2aace-6229-4c56-b894-48c2cdf942e8. Sondes 401/404. R03 · Soldes par tiers, projet et compte, reprises des règlements et pièces interexercices.

Suite — R06 · Nettoyage sélectif des brouillons échus.
V153 reçue à 100 % · 53137035774

V154 · #435 · 146255fa7420171689b6e066907dc87f4f98d5ec · CI [53137107402, 53137107397, 53137107407, 53137107398, 53137107400]. Paquet 18399429565 · SHA-256 86ca6e9f60e49b9689b6b27dd7a075005e4e8f0afce22b6c5684cac8f216686c.

### V154 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53137376674)

PR #435 · 146255fa7420171689b6e066907dc87f4f98d5ec · Worker b3265b26-ac30-4a59-ae27-b27ae1e0b00b · retour feed4ec5-5d07-48fc-a505-6f0c74f06f5a. Sondes 401/404. R06 · Nettoyage sélectif par titulaire et rôle, sans effacer les envois. R01 et R02 · poste de contrôle raccordé uniquement en recette isolée, 082c2e7.

Suite — V155 · R05 et R07, rapprocher les références de décision des actes et des derniers constats. R01 · liaison de session sous mandat. Conserver NH-DO-01 et C8-TX-01 fermés.
V154 reçue à 100 % · 53137376674

V155 · #436 · fc66e02ebfe6320d6bc08083510720acc90d994e · CI [53138261175, 53138261137, 53138261168]. Paquet 18401008996 · SHA-256 e8a84213206e01cd0c3c8fd811487161b64c8c33a1e0581cad6b429fe88aef72.

### V155 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53138531752)

PR #436 · fc66e02ebfe6320d6bc08083510720acc90d994e · Worker 106f9c51-9e73-4cd1-9a84-f2f41298d11e · retour b3265b26-ac30-4a59-ae27-b27ae1e0b00b. Sondes 401/404. R05 et R07 · Derniers avis et demande de vérification par lot. Aucun visa automatique. R01 et R02 · session156 privée conservée au commit 5ce8eef.

Suite — R03 et R06 · Rapprochement des comptes collectifs et reprise pédagogique.
V155 reçue à 100 % · 53138531752

V156 · #437 · 47436f3456d47717c3751cdf4d6d8cab70b52bd4 · CI [53168440165, 53168440113, 53168440174, 53168440111]. Paquet 18413106644 · SHA-256 ff07172673cc51a9dd0fa0d88de758da1416a3e7a95222a87ee0eb6d97065e9f.

### V156 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53168731499)

PR #437 · 47436f3456d47717c3751cdf4d6d8cab70b52bd4 · Worker 5ba77fa2-0e09-40a8-ae5f-5b69c63d09e7 · retour 106f9c51-9e73-4cd1-9a84-f2f41298d11e. Sondes 401/404. R03 et R06 · Rapprochements exportables des comptes collectifs et reprise du calendrier des cours manqués. Port financier de recette sans route distante. Bilan destiné à la Coordination générale dans continuite/BILAN_COORDINATION_V156.md.

Suite — R05 · rattachement des actes par opération sous mandat. R03 · justificatifs des écarts et annexes. R06 · mandats Parrain et Marraine. NH-DO-01 et C8-TX-01 restent fermés.
V156 reçue à 100 % · 53168731499

V157 · #438 · ec1eecd82c17deb48004cb71ead2bdcef86072c4 · CI [53169621589, 53169621582, 53169621560, 53169621591]. Paquet 18413374281 · SHA-256 bf220f3881cfe2f4df4f2665590d15ce484e2be06e147ed199866f63ca12f179.

### V157 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53169940100)

PR #438 · ec1eecd82c17deb48004cb71ead2bdcef86072c4 · Worker e266a527-cdd1-4ce2-bd32-33f5980e1109 · retour 5ba77fa2-0e09-40a8-ae5f-5b69c63d09e7. Sondes 401/404. R05 et R03 · Dossiers de campagne reliés aux pièces du journal, écarts et rubriques SN. R01 et R02 · raccord local d796f7b.

Suite — R06 · accompagnement sous mandat, sans divulgation des remises. R03 · justification des soldes SMT et SN. NH-DO-01 et C8-TX-01 fermés.
V157 reçue à 100 % · 53169940100
R06 · node qualification/accompagnement157.test.mjs <source Web ec1eecd> réussi en local. Prochain raccordement à la source de consentement sous mandat.

V158 · #439 · 88f290a8284acf28f9938d72c89939e5b5941931 · CI [53170922660, 53170922652, 53170922666]. Paquet 18414036750 · SHA-256 d79a52adefc939b2f8aa0b48afdbe97c6672e123f24b5fe690b8e10c419de054.

### V158 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53171179041)

PR #439 · 88f290a8284acf28f9938d72c89939e5b5941931 · Worker 39a2875a-935c-4aa5-af26-3a54972925d7 · retour e266a527-cdd1-4ce2-bd32-33f5980e1109. Sondes 401/404. R03 R05 R07 · Pièces des soldes et originaux des lots. R01 R02 R06 · raccordements privés e50fd63 et cc178a9.

Suite — R03 · reports justifiés entre exercices. R05 · constat externe. R06 · sources approuvées et quotas. R01 R02 · décision de conservation et hôte attesté. NH-DO-01 et C8-TX-01 fermés.
V158 reçue à 100 % · 53171179041

V159 · #440 · 0d3daabf677c2d236ee1b3db503545a277427297 · CI [53205438815, 53205438853, 53205438791, 53205438830]. Paquet 18428210859 · SHA-256 5fde8fb6c7f68bb2a7db781e57e5e0473fcd426e1bb999d43007f95678e16815.

### V159 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53205662629)

PR #440 · 0d3daabf677c2d236ee1b3db503545a277427297 · Worker de1d114f-b6d8-4db5-87a7-0f59060c640f · retour 39a2875a-935c-4aa5-af26-3a54972925d7. Sondes 401/404. R03 R05 R07 · Reports justifiés et bilans de lot recalculés. R01 R02 R06 · lecteur privé 9fa4fd4.

Suite — Reports antérieurs à N−1, rapprochement des décisions et constat externe. Hôte de confiance et attestations à établir. NH-DO-01 et C8-TX-01 fermés.
V159 reçue à 100 % · 53205662629

V160 · #441 · 322c14c00e8982e8c636d4051dc2a9c4c6e50542 · CI [53236288189, 53236288225, 53236288257]. Paquet 18440187873 · SHA-256 c7b3e3ea9522f1fd3c5918904aaf4230409d0768d8c0e689ebcfce40e4a50c11.

### V160 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53236540640)

PR #441 · 322c14c00e8982e8c636d4051dc2a9c4c6e50542 · Worker 345cece6-6c1d-4e01-bbc4-309e8200050c · retour de1d114f-b6d8-4db5-87a7-0f59060c640f. Sondes 401/404. R03 R05 R07 · Historique des exercices, résultat et campagnes consolidées. R01 R02 R06 · préparatifs privés 33b8e6b.

Suite — Poursuivre le lien entre décisions de régularisation et opérations, puis les contrôles des états sous visa professionnel. NH-DO-01 et C8-TX-01 fermés.
V160 reçue à 100 % · 53236540640

V161 · #442 · fc1a63543288dc80f52155f62cee56218d3b3328 · CI [53237650142, 53237650175, 53237650160, 53237650143]. Paquet 18441211421 · SHA-256 7e7c7e107d0b0872aaf04a4023f86f5436e29a1a4acc2b79fdd84f40845eb69c.

### V161 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53237852986)

PR #442 · fc1a63543288dc80f52155f62cee56218d3b3328 · Worker c1e81773-6fb4-41e5-b443-42a182ec73da · retour 345cece6-6c1d-4e01-bbc4-309e8200050c. Sondes 401/404. R03, R05/R07 · Dépenses par lot, avis à examiner, export annuel SMT/SN. R01/R02 et R06 · protections de fin de lecture en recette privée.

Suite — Relier les écarts aux réponses du contrôle indépendant sous mandat. NH-DO-01 et C8-TX-01 fermés.
V161 reçue à 100 % · 53237852986

V162 · #443 · 18241753be70f982646695afbccce15db033df7e · CI [53239175178, 53239175180, 53239175217]. Paquet 18441462370 · SHA-256 3b9c54d8b2ba84c98927feb34275346fb3927857960ffaa7f8fc9221ae4f8d37.

### V162 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53239451436)

PR #443 · 18241753be70f982646695afbccce15db033df7e · Worker 0f0b3d56-ee37-49f6-b0f0-e2697bd7a3f1 · retour c1e81773-6fb4-41e5-b443-42a182ec73da. Sondes 401/404. R03/R05/R07 · fiche de révision et circuit quantitatif par lot. Poste SQLite, calendrier et préparation Android privés.

Suite — Poursuivre les chaînes documentaires et la qualification des sources approuvées. Aucun accès distant NH-DO-01 ou C8-TX-01.
V162 reçue à 100 % · 53239451436

V163 · #444 · aba60cb19d3e90b30bca80deaac19b3aa306bfae · CI [53239869784, 53239869829, 53239869787, 53239869852]. Paquet 18442531259 · SHA-256 c67da210c854cdb2ae88d59ef73840ed59ade02b6fa08d4442d97f74d69e078f.

### V163 · [Réception à 100 %](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53240124557)

PR #444 · aba60cb19d3e90b30bca80deaac19b3aa306bfae · Worker 5aa2c10a-0a0c-43b1-94ac-9c40de293c13 · retour 0f0b3d56-ee37-49f6-b0f0-e2697bd7a3f1. Sondes 401/404. R06 · reprise explicite des files privées. R03 · lignes des avoirs rapprochées. R04 et R05 · trousses de vérification hors Cloud.

Suite — Rapprocher les remboursements du journal et rattacher les actes aux versions des originaux sous mandat. NH-DO-01 et C8-TX-01 fermés.
V163 reçue à 100 % · 53240124557
