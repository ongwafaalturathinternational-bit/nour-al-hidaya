# Reprise technique V22 — 14 décembre 2026

Base #283, vitrine #284 ea12d44ab5d79fc45ebde6435381ff551daefc52. Quatre workflows réussis, dont Android 49224247708. Les 34 fichiers Web du paquet local ont été comparés octet par octet aux ressources de l’APK. Aucun déploiement. Ne pas désinstaller une version avec des écritures en attente.

Construire depuis une copie propre avec les dépendances du workflow Android et WAT_FIREBASE_ENV=staging node scripts/prepare-capacitor-web.mjs puis node scripts/check-web-precache.mjs. Cache SDK facultatif WAT_FIREBASE_SDK_DIR. Le contrôle de révision du portail est un contrôle de cohérence du paquet. Les droits sont à vérifier côté serveur pour chaque opération.

## Éditorial

Le service est limité à l'émulateur. Le Worker statique ne publie aucune route serveur. GET /api/editorial/public projette uniquement les versions publiées. POST /api/editorial/manage attend Firebase ID, App Check et les habilitations courantes communes à staffAccess et editorialGrants, avec bornes UTC début inclus et fin exclue. Ne jamais activer sur la base du seul rôle technique.

Commandes JSON avec id, expected (révision courante, zéro à la création), action. draft ajoute content (type, programme, date ISO, title et body en fr/en/ar). submit puis approve par une autre personne puis publish. archive retire la publication. restore avec source numérique crée un nouveau brouillon. Un conflit 409 impose relecture. Les médias, les dons et les indicateurs sont exclus du circuit texte tant que leurs preuves spécifiques ne sont pas qualifiées.

Suite à raccorder avant recette distante : consultation privée des révisions et interface institutionnelle, vérificateurs réels, identité du projet, revue des mandats et des périmètres, règles de diffusion des médias, attestation PC/A12. Aucun droit réel accordé. #151, #152, #153 et DS003-A ouverts. Clôtures suspendues.
