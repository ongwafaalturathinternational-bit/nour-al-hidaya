# WAT — Nour Al-Hidaya : candidat Operations-02
Base distante : version 29 du Worker wat-connect-staging. Préserver la version et les données. Ne pas fusionner.
## Préconditions
- Qualifier le SHA de tête de la PR #305, vérifier les cinq workflows et l'artefact exact du candidat, relever son SHA256 avant toute autorisation de déploiement.
- Réutiliser les comptes fictifs 01 (vérificateur) et 02 (agent), les deux identités de service et les secrets actuels. Ne pas créer de clé ni modifier IAM, les règles Firebase, la production ou le compte fondateur.
- Après autorisation distincte de la Présidence, ajouter uniquement learning.sessions.manage et learning.attendance.manage aux scopes de staffAccess et aux scopeGrants de l'affectation existante du compte 02. Ne pas prolonger l'expiration ou élargir le périmètre sans accord. Le compte 01 conserve ses droits actuels.
- Vérifier que l'affectation de recette est encore valide (expiration prévue 21 décembre 2026 à 03:57:41 UTC).
## Configuration du candidat (non déployé)
Préserver tous les flags et bindings actifs de la version 29. Ajouter uniquement WAT_ENABLE_LEARNING_SESSIONS=true et WAT_ENABLE_LEARNING_ATTENDANCE=true, avec WAT_NOUR_RECIPE_WRITE=true. GET historique emprunte l'identité de lecture existante, sans HMAC ni clé d'écriture dans l'environnement transmis. Les mutations utilisent l'identité d'écriture existante et le HMAC existant. Le code impose le dossier de recette et la séparation des acteurs. Aucun nouveau secret. Vérifier la correspondance des assets et du script au même SHA; retour arrière version 29.
## Recette distante après autorisation
1. Agent 02 : ouvrir /nour-admissions; groupe NOUR-REC-20261218-01-GROUPE; intitulé RECETTE NOUR Coran; date du jour à Cotonou. Enregistrer la séance et relever son identifiant.
2. Agent 02 : inscrire une présence pour 740ad1a0-6c22-4cc0-8966-0c28ae00c7bf; vérifier le reçu. Consulter le suivi individuel prérempli. Vérifier date, statut, référence de séance et bilan de page.
3. Créer des séances fictives distinctes pour les états absent et excusé. Vérifier trois lignes et le taux de présence de 1/3 (33 % si sur la même page). Le taux porte uniquement sur les états enregistrés de la page, absences excusées incluses dans le dénominateur. Ce n'est pas le taux de l'ensemble des séances prévues.
4. Vérifier la protection contre les doubles présences et le refus d'un dossier extérieur. Compte 01 : aucune interface d'écriture pédagogique; vérifier refus côté serveur en recette de sécurité.
5. Tester FR/EN/AR, Android A12, déconnexion, changement de compte, et la reprise hors connexion chiffrée avec une séance fictive distincte. Ne pas conserver de phrase de reprise dans le dépôt.
6. Vérifier que les admissions et les routes institutionnelles de la version 29 restent disponibles; contrôler les erreurs et les limites du Worker Free. Aucune donnée réelle.
## État
Code de suivi individuel, lecture paginée (40), bilan de page, écritures et tests de cloisonnement préparés. Les résultats CI du SHA final, l'artefact, le SHA256, l'autorisation, le déploiement et la recette distante restent des preuves distinctes. Ne pas déclarer une étape réalisée sans preuve.
