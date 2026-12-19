# Nour Al-Hidaya — candidat Registre 03 (V32)
Date : 19 décembre 2026. Base qualifiée : V31, commit f0fcfad90db98bf5266c33ab9a788271dd82b7cb, PR #305.

## Constat terrain V31 (recette Présidence)
- 4 présences persistantes : 2 présent, 1 absent, 1 excusé, taux de la page 50 %.
- Le doublon est refusé et les 4 écritures demeurent intactes.
- Agent 01 : les deux écrans pédagogiques d'écriture sont absents. Ce constat d'interface n'est pas une preuve serveur distante.
- Les séances ne peuvent pas être consultées sans leur référence ou sans une présence préalable.

## Candidat technique
Un GET privé /api/learning/groups/:groupId/sessions utilise le flag existant WAT_ENABLE_LEARNING_SESSIONS, le projet staging, App Check, Auth, staffAccess, affectation active et périmètre fictif canonique. Il utilise exclusivement l'identité de lecture existante, sans HMAC ni clé d'écriture. La lecture Firestore est limitée à 41 documents (40 affichés et un indicateur de page suivante), projetée sur les seuls champs requis, filtrée par groupe et contrôlée à nouveau avant réponse. Le curseur est un identifiant de document; le tri par date est effectué sur chaque page seulement. Aucun changement de règle ni d'index Firebase.

Le registre affiche la date et l'intitulé de chaque séance fictive, même sans présence; un bouton remplit sa référence dans Présences. Le choix de l'apprenant ne retourne que l'inscription fictive active déjà autorisée et seulement après une autorisation distincte learning.attendance.manage; aucun nom, e-mail, profil ou dossier privé n'est lu. Le libellé « Apprenant fictif admis » et un suffixe de référence permettent la sélection en un clic. Les références restent éditables comme solution de secours. Les boutons et messages sont trilingues, avec direction RTL en AR; le changement de compte efface la sélection et les résultats. Pas de refonte graphique.

La file chiffrée existante reste réservée aux opérations de séance et présence; elle ne conserve pas le registre ou l'identité privée hors connexion. Son chiffrement, son association au compte et l'identifiant d'opération ont été testés sans appel réel.

## Qualification
- 15 tests Node ciblés réussis (tests/learning-api-nour-recipe.test.mjs, tests/staging-service.test.mjs, tests/nour-session-register.test.mjs) : séparation des rôles au niveau serveur simulé, refus de référence extérieure, absence de jeton, révocation, curseur, pagination, contrôle des lignes, identité de lecture, CRUD interdit sur GET, validation client, libellés FR/EN/AR, chiffrement et réémission identique.
- Le scénario scripts/recette-nour-registre.py couvre 360x800 et 1366x768, sélection, bascule FR/EN/AR, sauvegarde chiffrée IndexedDB, fermeture/réouverture, reprise avec la même opération, effacement après reçu et changement de compte. Toutes les requêtes sont interceptées, sans accès aux services réels. Le navigateur local n'est pas exécutable; ce scénario est à exécuter par le workflow navigateur et n'est pas déclaré réussi par anticipation.
- Restent la vérification distante après autorisation d'un SHA précis, le contrôle sur Samsung A12 et la sélection nominative hors périmètre fictif (nécessite une habilitation métier appropriée; ne pas exposer de données privées ni élargir de droits par défaut).

## Garde-fous
Aucun déploiement, changement de données, de compte, d'habilitation, de règles Firebase ou de facturation. V31 doit rester en service jusqu'à autorisation distincte. Paquet à générer et à vérifier avec le SHA de ce candidat, puis recette staging uniquement avec données fictives et retour possible à V31. La PR #305 reste en brouillon non fusionnée.
