# WAT Connect · Cycle 5 · 21 décembre 2026

## Reprise

V40 Web active sur wat-connect-staging. PR #315, commit d6ff2a112ea3d75e6e02e9c1bd1d2db22bd724da, artefact 17400979345 vérifié par SHA-256 acb2409dd75cb8ef8ead5b164dc43bb6fcbfec966c351e7d55fe5e2b2e67e457. Déploiement 350e43ed-38c3-4b38-b3b4-a8187c839609 le 21 décembre à 03 h 35 au Bénin. Version 515f73cb-243c-485f-8f62-0ed91c60de52 à 100 %. Retour possible vers V39 582300d1-0c55-433e-bcf2-f7342554cddb. Les 40 versions sont conservées. Les empreintes des 31 modules, des liaisons et de la configuration d’exécution sont inchangées.

NH-29 sur le staging. Six changements EN, AR, FR, AR, EN, FR après remplissage des onze champs. Sept valeurs comparées directement. Deux adresses et deux mots de passe masqués par le navigateur, champs restés remplis. Annulation sans soumission. Les tests isolés comparent les onze valeurs en clair avec des données fictives. Le premier affichage a été réinitialisé une fois avant saisie, cause non établie. La V41 protège le formulaire invité lors du premier rappel anonyme, des événements réseau et d’un changement de contrôleur. La recette A12 physique reste ouverte.

## Campagnes · adaptateur serveur privé

La fabrique createStagingCampaignService reçoit une application Admin de staging, les identifiants App Check autorisés, une clé de reçu HMAC non exportable et un lecteur privé. Elle ne lance aucun serveur à l’import. Aucun appel réel réalisé. Les essais portent sur l’émulateur et les doubles de lecture. La qualification des sources réelles exige une revue autorisée des pièces et de leurs métadonnées. Aucun droit n’est créé par le code.

| Source | Contrôle | État avant activation |
|---|---|---|
| staffAccess et projects | Profil actif, rôle, portée de chaque commande et programme relus dans la transaction | Vérifier la correspondance des portées réelles pour Ramadan et Tabaski |
| projects/{projet}/campaignMandates/{uid} | Affectation explicite au projet, opération, mandat, autorité, séance, dates, révision et empreinte | Contrat proposé. Aucune affectation créée |
| governanceMandates et governanceOriginalHeads, Versions, ContentChecks, Withdrawals | Acte en vigueur, révision courante, contrôle par un tiers, récusation, exclusion et révocation | Registre existant de recette. Délégations refusées en attente de qualification de la chaîne |
| campaigns/{projet}/{nature}/{référence}/{révision} | Lecture privée par clé exacte. Natures receiving, returns et finance. Taille de 1 octet à 10 Mio, SHA-256 comparé à la pièce attendue | Aucun stockage créé ou connecté. Valider le fournisseur, la confidentialité et la rétention |
| Achats, retours et écritures | Budget, dossier, statut, montant et révisions vérifiés, reçu idempotent, contrôle de l’original et relecture du retour | Rejouer sous profils autorisés avec des données exclusivement fictives |

### Conditions de décision

1. Confirmer le périmètre de chaque campagne, les actes, les mandats directs et les justificatifs. Vérifier les plages en millisecondes UTC avec une fin exclusive et la date métier au Bénin. L’affectation ne peut élargir un mandat.
2. Contrôler séparément l’identité serveur de moindre privilège, la base Firestore staging, les identifiants d’application, la clé dédiée et le fournisseur privé. Le SDK Admin utilise les droits serveur. Aucune modification des règles Firebase par cette PR.
3. Établir un plafond de coût effectivement opposable pour calcul, lectures, écritures, stockage et transferts. La déclaration de plafond à zéro dans la configuration ne constitue pas un contrôle de facturation. La gratuité du Web statique ne prouve pas celle du service transactionnel.
4. Obtenir une décision distincte avant tout déploiement serveur, liaison WAT_CAMPAIGNS ou activation. La PR ne configure aucun de ces éléments. Le Worker de V40 reste inchangé. Une publication Web seule ne crée aucune route.
5. Avant ouverture, qualifier la fermeture par défaut, les refus interprojets, les révocations, deux réceptions concurrentes, les preuves substituées et les rejeux après interruption. Si un contrôle échoue, maintenir le service fermé. Un retour de version ne défait pas une écriture métier.

## Réexamen des 84 branches

Comparaison avec V40 des différences GitHub des 84 PR restantes du cycle 4. 216 couples PR et fichier sur 96 chemins distincts, pour 73 PR. Onze autres portent sur des documents ou ne présentent pas de chemin technique retenu. Sélection des huit premiers fichiers au plus par PR parmi JS, MJS, TS, CSS, HTML, Python, règles et YML. Les lignes sont les ajouts distincts de 15 à 800 caractères retrouvés dans le même fichier après retrait des espaces de bord. Une ligne déplacée peut être comptée. Un fichier identique ne qualifie pas la PR entière. Aucun import de branche en bloc.

| PR | Objet | Fichiers comparés | Identiques | Ajouts retrouvés | Suite |
|---|---|---:|---:|---:|---|
| [#299](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/299) | Préparer la consultation mobile isolée du candidat #298 | 3 | 0 | 0/165 | Aperçu obsolète de #298 |
| [#291](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/291) | Android • Canal pilote stable à signer hors CI | 1 | 0 | 0/65 | Conserver la procédure de signature. Aucun ancien binaire |
| [#249](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/249) | Club Khuddam · retrouver une candidature après perte d’accusé | 2 | 0 | 64/67 | Déjà présent pour les accusés perdus, retrait de consentement testé en V41 |
| [#240](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/240) | Comptes staging · vérifier la session et l’attestation applicative | 2 | 1 | 70/71 | Réutiliser le contexte vérifié du serveur |
| [#226](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/226) | Secrétariat · vérifier l’autorisation de décision dans le tableau | 4 | 0 | 84/91 | Revue fonctionnelle ciblée à poursuivre |
| [#225](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/225) | Comptes P0 · expirer et réémettre les remises confidentielles | 2 | 0 | 35/44 | Revue fonctionnelle ciblée à poursuivre |
| [#223](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/223) | Terrain · rapprocher les mouvements de stock à la révision du projet | 2 | 0 | 63/66 | Conserver les révisions et la pièce financière figée |
| [#222](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/222) | Comptes P0 · préparer la remise confidentielle et le reçu d’invitation | 2 | 0 | 66/80 | Revue fonctionnelle ciblée à poursuivre |
| [#218](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/218) | Terrain · rapprocher un retour de stock documenté (F27-06) | 2 | 0 | 89/111 | Relecture de l’original au retour avant réintégration |
| [#214](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/214) | Terrain : qualifier le débit de stock et le reçu de distribution | 2 | 0 | 91/98 | Conserver le débit transactionnel et les reçus |
| [#213](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/213) | Finance : comparer les décomptes incrémentaux au registre | 5 | 3 | 82/84 | Conserver les compteurs. Séparer les valeurs manquantes des écarts |
| [#212](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/212) | Nour : préparer une inscription assistée sans compte du bénéficiaire | 4 | 0 | 173/182 | Conserver la procédure avec consentement versionné |
| [#207](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/207) | Finance : restituer les écarts par support, période et révision | 2 | 0 | 39/45 | Détailler les écarts par source, support et révision |
| [#195](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/195) | Présences : écarter les lectures concurrentes obsolètes | 3 | 0 | 47/48 | Revue fonctionnelle ciblée à poursuivre |
| [#183](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/183) | Nour : rapprocher un reçu de son inscription assistée | 2 | 0 | 24/27 | Conserver le reçu des inscriptions assistées |
| [#172](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/172) | Club Khuddam : isoler les actions de vérification par session | 2 | 0 | 65/67 | Conserver les actions isolées du compte candidat |
| [#156](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/156) | Préserver les files Nour en cas de lecture locale impossible | 2 | 0 | 64/74 | Conserver les files par compte. Ne pas convertir une erreur de lecture en liste vide |
| [#154](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/154) | Coordination — Lot 002 : rétablir les contrôles de construction web et Android | 2 | 0 | 50/55 | Revue fonctionnelle ciblée à poursuivre |
| [#150](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/150) | OpenCode lot 002 — Sécuriser le cache et le fonctionnement hors connexion | 4 | 0 | 649/684 | Revue fonctionnelle ciblée à poursuivre |
| [#149](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/149) | OpenCode lot 001 — Renforcer les tests de sécurité du service worker | 1 | 0 | 457/503 | Revue fonctionnelle ciblée à poursuivre |
| [#127](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/127) | Finance — rendre le module accessible aux contrôleurs habilités | 2 | 0 | 4/12 | Revue fonctionnelle ciblée à poursuivre |
| [#121](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/121) | Finance — ignorer les erreurs tardives après un changement de compte | 2 | 0 | 16/21 | Revue fonctionnelle ciblée à poursuivre |
| [#119](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/119) | Finance — conserver les identifiants des documents Firestore | 2 | 0 | 46/46 | Revue fonctionnelle ciblée à poursuivre |
| [#109](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/109) | Nour — démarrer les deux files de synchronisation indépendamment | 2 | 0 | 27/28 | Protéger les saisies invitées lors des événements réseau |
| [#108](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/108) | Nour — reprendre la synchronisation après une lecture distante en échec | 2 | 0 | 25/29 | Revue fonctionnelle ciblée à poursuivre |
| [#105](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/105) | Nour — afficher l’état d’envoi réel des devoirs | 2 | 0 | 36/42 | Conserver la confirmation de synchronisation |
| [#104](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/104) | Nour — signaler les échecs de mise en file hors connexion | 2 | 0 | 18/22 | Conserver les alertes si stockage impossible |
| [#100](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/100) | WAT — lancer le build APK quand une ressource embarquée change | 2 | 0 | 0/16 | Revue fonctionnelle ciblée à poursuivre |
| [#99](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/99) | WAT — mettre en cache Gradle pour le build APK staging | 2 | 0 | 0/9 | Revue fonctionnelle ciblée à poursuivre |
| [#95](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/95) | Nour — tester les routes du bundle Wrangler compilé | 1 | 0 | 0/29 | Vérifier les chemins absents ou renommés |
| [#94](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/94) | Nour — isoler le build du Worker API staging | 2 | 0 | 2/18 | Vérifier les chemins absents ou renommés |
| [#93](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/93) | Nour — vérifier le rejeu après une réponse Firestore perdue | 1 | 0 | 2/24 | Revue fonctionnelle ciblée à poursuivre |
| [#92](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/92) | Nour — refuser les valeurs Content-Length invalides | 2 | 0 | 0/11 | Revue fonctionnelle ciblée à poursuivre |
| [#91](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/91) | Nour — renseigner le défi Bearer sur les réponses 401 | 2 | 0 | 1/10 | Revue fonctionnelle ciblée à poursuivre |
| [#90](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/90) | Nour — vérifier le jeton agent avant la transaction Firestore | 3 | 0 | 4/45 | Revue fonctionnelle ciblée à poursuivre |
| [#89](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/89) | Nour — refuser les requêtes agent sans Bearer avant transaction | 4 | 0 | 1/17 | Revue fonctionnelle ciblée à poursuivre |
| [#88](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/88) | Nour — recette staging de la route agent | 0 | 0 | — | Revue documentaire |
| [#87](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/87) | Nour — raccorder la configuration staging de la route agent | 2 | 0 | 27/38 | Revue fonctionnelle ciblée à poursuivre |
| [#78](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/78) | Agenda — recette des reçus de rappel | 0 | 0 | — | Revue documentaire |
| [#77](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/77) | Agenda — distinguer le transport d’un reçu non confirmé | 2 | 0 | 16/18 | Revue fonctionnelle ciblée à poursuivre |
| [#76](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/76) | Agenda — refuser les rappels incomplets | 2 | 0 | 13/15 | Revue fonctionnelle ciblée à poursuivre |
| [#74](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/74) | WAT — préserver les identifiants du registre Activités et Présences | 2 | 0 | 17/20 | Revue fonctionnelle ciblée à poursuivre |
| [#73](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/73) | WAT — préserver les identifiants du registre Projets | 2 | 0 | 27/27 | Revue fonctionnelle ciblée à poursuivre |
| [#72](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/72) | WAT — préserver les identifiants du registre Programmes | 2 | 1 | 26/26 | Revue fonctionnelle ciblée à poursuivre |
| [#69](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/69) | Finance — refuser les rôles inconnus sans exception | 2 | 2 | 7/7 | Conserver la politique d’accès et les tests présents |
| [#68](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/68) | WAT — vérifier Firebase staging avant publication Cloudflare | 2 | 0 | 2/14 | Revue fonctionnelle ciblée à poursuivre |
| [#66](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/66) | WAT — plan vérifié de consolidation des PR | 0 | 0 | — | Revue documentaire |
| [#65](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/65) | Nour — recette staging de la synchronisation hors connexion | 0 | 0 | — | Revue documentaire |
| [#57](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/57) | Nour — écrire atomiquement l’inscription, son reçu et son journal | 5 | 0 | 69/86 | Vérifier les chemins absents ou renommés |
| [#56](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/56) | Nour — distinguer la reprise technique d’une demande d’inscription | 3 | 1 | 38/40 | Vérifier les chemins absents ou renommés |
| [#55](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/55) | Nour — borner le flux JSON des demandes d’inscription | 3 | 2 | 48/50 | Vérifier les chemins absents ou renommés |
| [#54](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/54) | Nour — vérifier les périodes et les doublons dans le registre d’affectations | 6 | 3 | 20/21 | Vérifier les chemins absents ou renommés |
| [#53](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/53) | Agenda — rapprocher les reçus sans renvoyer de rappel | 2 | 0 | 12/48 | Revue fonctionnelle ciblée à poursuivre |
| [#52](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/52) | Agenda — distinguer acceptation et résultat incertain d’un rappel | 2 | 0 | 34/37 | Vérifier la clé de l’accusé et interdire le renvoi aveugle |
| [#51](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/51) | Agenda — vérifier la réservation concurrente sur Firestore Emulator | 1 | 0 | 28/28 | Conserver la recette concurrente existante |
| [#50](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/50) | Work — suivi distinct, coordination des PR et recette fonctionnelle | 0 | 0 | — | Historique documentaire, sans activation |
| [#49](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/49) | Agenda — réserver les rappels avec une transaction Firestore | 2 | 0 | 36/44 | Réservation et seconde lecture déjà présentes |
| [#48](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/48) | Agenda — contrôler la révision, l’audience et le consentement des rappels | 2 | 0 | 21/24 | Conserver la révision et le retrait de consentement |
| [#47](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/47) | Agenda — générateur iCalendar local et confidentiel | 2 | 0 | 71/72 | Réutiliser l’export iCalendar existant |
| [#46](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/46) | Annuaire et Club — protéger les saisies pendant les transitions de session | 3 | 0 | 5/7 | Revue fonctionnelle ciblée à poursuivre |
| [#45](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/45) | Activités et Présences — protéger les saisies au changement de session | 2 | 0 | 1/5 | Revue fonctionnelle ciblée à poursuivre |
| [#44](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/44) | Activités et Présences — protéger les soumissions et tracer la reprise | 2 | 0 | 6/13 | Revue fonctionnelle ciblée à poursuivre |
| [#41](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/41) | WAT — consolidation technique, diagnostic Cloudflare et recette | 0 | 0 | — | Revue documentaire |
| [#40](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/40) | Club Khuddam — fiabiliser l’accès à la candidature vérifiée | 2 | 0 | 37/38 | Revue fonctionnelle ciblée à poursuivre |
| [#36](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/36) | WAT — inventaire fonctionnel, recette et modèles administratifs | 0 | 0 | — | Revue documentaire |
| [#35](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/35) | Revue visuelle WAT — Lancement, Bienvenue et Vitrine | 8 | 0 | 2/179 | Vérifier les chemins absents ou renommés |
| [#34](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/34) | Refonte WAT — lancement, bienvenue et vitrine institutionnelle | 8 | 0 | 1/195 | Vérifier les chemins absents ou renommés |
| [#33](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/33) | WAT Connect — accès clavier, connexion et parcours Club | 4 | 0 | 1/17 | Revue fonctionnelle ciblée à poursuivre |
| [#31](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/31) | Coordination WAT — spécifications des 13 maquettes et recette | 0 | 0 | — | Revue documentaire |
| [#28](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/28) | Intégrer les identités graphiques officielles WAT Connect et Nour | 6 | 0 | 1/29 | Revue fonctionnelle ciblée à poursuivre |
| [#27](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/27) | [Draft] Nour Al-Hidaya — accessibilité de la navigation | 3 | 0 | 1/14 | Deux tests de navigation Nour repris |
| [#26](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/26) | [Draft] WAT Connect — cohérence des thèmes portail et PWA | 8 | 0 | 0/12 | Revue fonctionnelle ciblée à poursuivre |
| [#25](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/25) | [Draft] Lot 8 — accessibilité clavier des tableaux mobiles | 7 | 0 | 0/43 | Six régions accessibles au clavier, page courante et tests repris |
| [#24](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/24) | [Draft] Lot 9 — harmoniser l’écran Finances avec l’identité WAT | 5 | 1 | 73/77 | Revue fonctionnelle ciblée à poursuivre |
| [#23](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/23) | [Draft] Audit UI/UX comparatif WAT Connect | 0 | 0 | — | Revue documentaire |
| [#21](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/21) | [Draft] Sécuriser le provisionnement des comptes d'équipe WAT | 8 | 0 | 19/137 | Provisionnement soumis à autorisation distincte |
| [#19](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/19) | Staging — préparer un Worker Cloudflare séparé pour WAT Connect | 0 | 0 | — | Revue documentaire |
| [#18](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/18) | Sécurité — faciliter la vérification des comptes WAT Connect | 2 | 0 | 1/6 | Revue fonctionnelle ciblée à poursuivre |
| [#17](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/17) | Sécurité — réserver les accès d'équipe aux comptes vérifiés | 8 | 0 | 40/86 | Revue fonctionnelle ciblée à poursuivre |
| [#16](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/16) | Staging — test automatisé des alias Firebase | 2 | 0 | 1/11 | Vérifier les chemins absents ou renommés |
| [#15](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/15) | Staging — procédure sûre pour les règles Firestore | 0 | 0 | — | Revue documentaire |
| [#14](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/14) | Staging — tests et garde-fou d'initialisation Firebase | 3 | 0 | 11/58 | Revue fonctionnelle ciblée à poursuivre |
| [#13](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/13) | Staging — séparation explicite des environnements Firebase | 1 | 0 | 15/20 | Revue fonctionnelle ciblée à poursuivre |
| [#12](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/12) | Lot 9 — Gestion financière sécurisée de WAT Connect | 8 | 0 | 352/738 | Isoler les modules de comptabilité avant revue dédiée, sans import global |
