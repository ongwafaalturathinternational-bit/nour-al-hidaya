# Reprise technique V22 — 14 décembre 2026

Base #283, vitrine #284 ea12d44ab5d79fc45ebde6435381ff551daefc52. Quatre workflows réussis, dont Android 49224247708. Les 34 fichiers Web du paquet local ont été comparés octet par octet aux ressources de l’APK. Aucun déploiement. Ne pas désinstaller une version avec des écritures en attente.

Construire depuis une copie propre avec les dépendances du workflow Android et WAT_FIREBASE_ENV=staging node scripts/prepare-capacitor-web.mjs puis node scripts/check-web-precache.mjs. Cache SDK facultatif WAT_FIREBASE_SDK_DIR. Le contrôle de révision du portail est un contrôle de cohérence du paquet. Les droits sont à vérifier côté serveur pour chaque opération.

## Éditorial

Le service est limité à l'émulateur. Le Worker statique ne publie aucune route serveur. GET /api/editorial/public projette uniquement les versions publiées. POST /api/editorial/manage attend Firebase ID, App Check et les habilitations courantes communes à staffAccess et editorialGrants, avec bornes UTC début inclus et fin exclue. Ne jamais activer sur la base du seul rôle technique.

Commandes JSON avec id, expected (révision courante, zéro à la création), action. draft ajoute content (type, programme, date ISO, title et body en fr/en/ar). submit puis approve par une autre personne puis publish. archive retire la publication. restore avec source numérique crée un nouveau brouillon. Un conflit 409 impose relecture. Les médias, les dons et les indicateurs sont exclus du circuit texte tant que leurs preuves spécifiques ne sont pas qualifiées.

Suite à raccorder avant recette distante : consultation privée des révisions et interface institutionnelle, vérificateurs réels, identité du projet, revue des mandats et des périmètres, règles de diffusion des médias, attestation PC/A12. Aucun droit réel accordé. #151, #152, #153 et DS003-A ouverts. Clôtures suspendues.

## 14 décembre 2026 — intégration V2.5 sur #290

Accueil, connexion et espace privé dans index.html avec les deux logos et l’animation extraits de la référence. La V22 reste la vitrine. Aucun sélecteur de profil fictif. Les liens suivent les droits existants. Les compteurs portent sur les documents lisibles par collection, sans filtrage métier ni total consolidé. Au-delà de 200, indication de dépassement. Une lecture indisponible reste distincte de zéro. Rédaction réservée au rôle president, export texte local après relecture du droit. Aucun envoi, archivage ou signature. Changer de langue ou quitter efface le brouillon, exporter avant de quitter sur un appareil autorisé.

Contrôles locaux de navigation Web 54/54. Contrôle isolé de présentation, menu, téléchargement et retrait des accès avec réponses fictives en FR, AR et EN aux largeurs 1366, 360 et 820. Recette distante, persistance GED, reprise de tous les écrans métier et Samsung A12 restent à qualifier. Conserver les règles effectivement déployées et le canal Android distinct de #291. Aucun déploiement de cette branche. Maintenir les six TODO, DS003-A et les clôtures suspendues.

## 15 décembre 2026 — Work 2 • recette V2.5

Autorisation limitée au commit bd441eb4bba702bfafd300d8c10e2544fc517bf5 de #292 sur wat-connect-staging. Version a6896ad9-f198-42dc-be88-243dd45e352c à 100 %, déploiement dfc85cf5-ac56-4ea4-b0e4-d7fd35da3684. Retour possible par réaffectation du trafic à 591530c8-26d2-4bb9-9f93-3699462db641 (#290). Aucune fusion, production, modification Firebase, facturation ou modification de compte. Recette https://wat-connect-staging.ongwafaalturathinternational.workers.dev/

Contrôles effectués sur les 15 empreintes Git modifiées, reconstruction à révision fixe, SDK vérifiés, zéro ressource réclamée par la session Cloudflare, accueil et 42/42 ressources distantes identiques. Le service statique seul est confirmé. Ni session Firebase privée ni appareil physique vérifiés. Ne pas écraser cette révision avec la tête de branche.

Source V2.5 SHA-256 36d0b67523a58db3c5f9c99a41be92bcd77e94005b2fede5e7c5a2c945e69641. Conserver la vitrine Welfare V22, les logos et animations. Registre historique docs/WAT_WORK_PROGRESS.md sur work/suivi-qualite-wat, lot 041. Coordination horaire enregistrée le 15 à 01 h 02 Bénin. #291 Android distincte. Poursuivre les lots intégrés sans nouvelle maquette, avec données fictives et coût nul. Prochain contrôle sur les responsabilités, la reprise des lettres et les indicateurs. WAFIKRA reste isolé.

## 15 décembre — décision de la Présidence après essai Samsung A12

Non-validation graphique et fonctionnelle de bd441eb4. Le déploiement technique est reconnu. Conserver la V2.5 originale et reprendre ses composants sans substitution. Le DOM déployé omet notamment les onglets et les priorités. Les sélecteurs #main du tableau de bord ne ciblent pas le bon écran. Vérifier les 15 profils de référence, les données manquantes et les trois langues sur mobile et ordinateur. Aucune nouvelle activation autorisée. Coordination horaire relue à la reprise, dernière exécution enregistrée à 06 h 08 Bénin.

### Lot Work 2 — branche uniquement

La version active reste bd441eb4. Référence V2.5 lue dans Chromium. En-tête, onglets, pilotage, composition, icônes et deux logos de navigation repris du DOM et des ressources d’origine. Comparaison 360/1366. Navigation selon les accès, aucun choix de rôle à la connexion. Les 15 profils de référence ont des libellés de présentation. Les identifiants absents de la matrice réelle ne créent aucune habilitation. Les rubriques sans route restent désactivées. Vérifier les correspondances avec les mandats avant toute activation.

Projets en cours, priorités, alertes de retard et échéances limités aux projets lisibles. Activités filtrées par mois et statuts réels planifiée, annulée et réalisée. Au-delà de 200 ou hors lecture serveur fiable, pas de total consolidé. Budget, ménages, dossiers, campagnes restent indisponibles. L’espace des décisions utilise le client institutionnel uniquement si le drapeau staging déjà prévu est actif. Aucun changement de ce drapeau. La GED, les validations et la signature ne sont pas opérationnelles.

Rédaction locale pour Présidence, responsable administratif et Secrétariat général. Une copie locale chiffrée par projet, utilisateur et rôle sur demande, phrase distincte non conservée. Pour reprendre après reconnexion, ouvrir la rédaction et saisir la phrase de la copie. La perte de la phrase ou l’effacement des données navigateur ne permet pas la récupération. Aucun dépôt distant.

Contrôles locaux sur réponses fictives : 200 tests Node, navigation 54/54 et scripts/recette-espaces.py sur 21 configurations × 3 langues × 3 largeurs. Reprise et isolation de brouillon, retrait, refus, cache et dépassement testés. Aucun essai authentifié réel de ce lot. À poursuivre : comparaison visuelle de chaque métier, droits effectifs des profils, calendrier complet et GED, traductions métier, App Check, canal Android #291 et contrôle physique. WAFIKRA : trois Workers observés séparément en lecture seule, dernier lot Navigateur-Continuité à reprendre sans appel IA.

### Suite du lot 9bc8770 — contrôle des profils

Sur 9bc8770, la CI Firestore s’arrêtait dans le test de purge du filtre de période (élément sans propriété options). Remise à zéro par la longueur native du sélecteur. Les 26 contrôles du fichier concerné passent parmi 226 tests locaux. L’APK 9bc8770 a échoué au téléchargement Maven Central HTTP 429. Ne pas fournir d’APK non vérifiée.

Comparaisons de première vue sur 15 profils en français à 360 et 1366 px avec réponses fictives. Titres et rubriques repris, cartes métier trilingues, indicateurs de formation, raccourcis selon accès. 189 configurations d’affichage rejouées. Le champ de profil simulé est exclu. Les statuts, l’identité connectée, les rubriques inaccessibles, certains boutons et les pages métier restent différents. Contrôler les affectations et libellés réels des profils et les écrans secondaires avant toute décision. Aucune nouvelle demande de déploiement.

WAFIKRA, sans rattacher son code au dépôt : 361 empreintes vérifiées dans le lot de continuité navigateur. Attente des deux articles de conversation avant fermeture du profil initial. Six scénarios locaux réussis sur trois profils Chromium temporaires et base fictive, sans accès au fondateur ni inférence distante. Vérification sur appareils et continuité distante restent ouvertes.

### Suite du 15 décembre — après 9d2f33e et lot 042
Reprise horaire relue (06 h 08 Bénin). Les décisions en lecture institutionnelle distinguent adoption, autorisation et exécution. Dates, alertes et priorités séparées par source. Le service institutionnel reste conditionné à son activation et aux mandats existants. Le transfert manuel de la copie chiffrée a été vérifié entre deux contextes Chromium indépendants, avec refus pour un autre compte. L’import ne remplace pas automatiquement la copie locale. 189 configurations rejouées. WAFIKRA reste séparé, aucun des trois Workers modifié. Staging inchangé, aucune promotion autorisée.

### Rédaction et GED — suite de 3eb9ede
Le volet brouillon privé réutilise les mandats du lecteur institutionnel. Seul l’émulateur est admis par le stockage. La route /api/institutional/draft exige activation explicite, vérificateur de contexte Firebase et App Check injecté, droits simultanés governance.correspondence.read et governance.correspondence.draft en double contrôle, autorité unique. Le droit draft est proposé pour les tests, aucun octroi réel. Une copie par compte, autorité et fonction avec historique de révisions, sans archivage ni signature. Le client contrôle la session et refuse les conflits. Tester la concurrence dans tests/correspondence-drafts.rules.test.mjs. Aucun paramètre distant modifié.

### Suite de 50aee04 — écrans secondaires, contrôles croisés et Android
Les cinq workflows de 50aee04 ont réussi. Run Firestore 49474097328, 566 réussites, zéro échec, six TODO, test GED n°83 sur émulateur avec attestation simulée. Projet, jalon, export et activité liée validés sur émulateurs. scripts/recette-ged.py couvre séparément le navigateur et un service intercepté, avec conflit, reprise et refus App Check simulé. Aucune attestation Firebase réelle. Les huit pages utilisant wat-navigation.js partagent les commandes sans rechargement, 48 contrôles locaux FR/EN/AR aux largeurs 360 et 1366. Les textes métier dynamiques et gabarits détaillés restent à examiner. 17 tests WAFIKRA de continuité et disponibilité réussis hors ligne.
Canal pilote #291 vérifié sans modification, workflow 49271870800, empreinte de l’APK non signée conforme et 37/37 ressources de #290 identiques. Le nouveau contrôle scripts/verify-pilot-assets.mjs compare les fichiers d’un paquet V2.5, exige le bon SHA et refuse les fichiers inattendus. Ne pas confondre avec la signature hors CI et le contrôle de version de scripts/sign-pilot.mjs. Pas de changement de révision du canal #291, aucun déploiement, aucune signature ni modification de compte.

## Lot 044 — 15 décembre 2026
Départ ef98af5, #292. Cloudflare a6896ad9 à 100 % sur bd441eb4. Les trois 404 ont la même cause immédiate. Seules les ressources statiques sont servies, sans main ni binding API. Le candidat antérieur possède des gestionnaires non assemblés et des fabriques réservées à l’émulateur. Gardes préservées. staging-edge.mjs prépare le routage et staging-service.mjs assemble la vérification Admin (révocation comprise), le lecteur et les transactions de brouillons. Trois tests locaux réussis dont le parcours avec doubles Admin, refus de jeton, écriture, relecture, conflit et mandat révoqué. Aucune qualification distante.
Avant toute activation, confirmer compatibilité et gratuité du runtime privé Firebase Admin, relier INSTITUTIONAL et ASSETS, limiter le passage prioritaire à /api/*, définir WAT_ENV staging et FIREBASE_PROJECT_ID wat-connect-staging des deux côtés. WAT_ENABLE_APPCHECK_PROBE seul en premier, clés publiques et applications staging autorisées à vérifier. Ensuite seulement WAT_ENABLE_INSTITUTIONAL_READ et WAT_ENABLE_DRAFTS côté services et assemblage Web. Pour le compte fictif autorisé, vérifier staffAccess actif et governancePortalGrants actif, périmètres communs governance.decisions.read avec decisionRefs et governance.correspondence.read + governance.correspondence.draft sur une autorité unique valide. Aucun octroi implicite. Aucune activation, modification de règles ou fusion.
