# Cycle 6 • WAT Connect • 21 décembre 2026

## Référence active

V41 Web sur wat-connect-staging à 100 % le 21 décembre à 09 h 04 (Bénin).
PR #316, 05cc828dea99bb6d177e89d22ba102003dd8df4c, exécution 50716409247, artefact 17402720745.
SHA-256 95f81b74248fc84f09d97bfd3f82a258a1f1edfc992090d964b991933b036a9a.
Version f6cfc194-ab23-464f-8801-0e84b5ab22a2, déploiement e841fbf1-8984-4259-af66-be6b2b4cd1be.
Les 31 modules de la V40 sont repris. ETag serveur, liaisons et paramètres identiques. Les versions 1 à 41 sont conservées.
Nour référence firebase-init.js avec le commit complet. Si régression confirmée, rétablir 100 % sur 515f73cb-243c-485f-8f62-0ed91c60de52 et vérifier la référence d6ff2a11. Ne pas supprimer de version.

## Qualification des sources

Console Firestore (default), Spark. Dernière publication de règles visible le 14 décembre. Contrôle de structure uniquement.

| Source observée | Décision |
|---|---|
| projects, programs, staffAccess | Collections visibles. Ni la portée effective des profils ni la correspondance des deux campagnes ne sont attestées. |
| governancePortalGrants, governanceSourceIntake, governanceSourceReview | Ces collections ne prouvent ni un mandat direct ni la validation d’un original. |
| governanceMandates, governanceOriginalHeads, governanceOriginalVersions, governanceOriginalContentChecks, governanceOriginalWithdrawals | Non visibles à la racine. Ne jamais fabriquer de mandat à partir du seul rôle. |
| projects/{id}/campaignMandates/{uid} | Sous-collection non vérifiée. Exiger la concordance projet, programme, acteur, rôle, séance, autorité, révision, empreinte, dates et opérations. |
| learningConsentProofs | Réservé à Nour. Aucun réemploi financier. Aucun fournisseur privé de pièces de campagne qualifié. |

## Essai distant proposé, activation suspendue

1. Isoler un environnement de recette sans accès aux données métier. Le lecteur V41 impose wat-connect-staging et refuse l’émulateur en mode distant. Un projet distinct demanderait un adaptateur dédié et une nouvelle qualification. Ne pas élargir la liste de projets ni lancer cet essai sur la base partagée.
2. Avant tout essai, obtenir une décision distincte sur l’isolation, les ressources et les droits. Exiger un hébergement gratuit confirmé sans facturation, une identité technique limitée aux fixtures, Auth et App Check de recette, une clé de reçu non exportable et un stockage privé en lecture seule. Refuser tout besoin de plan payant. Aucun provisionnement effectué.
3. Préparer RAMADAN-TEST et TABASKI-TEST, deux opérateurs fictifs de périmètres disjoints et un contrôleur indépendant. Utiliser un mandat direct et un original contrôlé par un tiers. Vérifier clé exacte, taille de 1 à 10 485 760 octets et empreinte de chaque pièce receiving, returns et finance.
4. Rejouer une réception identique depuis deux appareils. Attendre une seule écriture et le même reçu. Opposer une commande différente à clé identique, une pièce retirée, une date de fin atteinte, une affectation croisée et une révocation concurrente. Exiger zéro mutation en cas de refus. Vérifier le stock et le rapprochement sur les deux appareils.
5. À la première anomalie, fermer le chemin de test, retirer les accès éphémères autorisés et comparer les compteurs initiaux. Conserver uniquement les preuves anonymisées. Nettoyage limité aux fixtures identifiées après autorisation. Ne pas utiliser un retour arrière Web pour annuler des écritures.

## Reprise fonctionnelle

V42 prolonge NH-29 et teste le focus et la sélection après le premier rappel anonyme, les événements réseau et six changements de langue. Les parcours habilités, le Samsung A12 physique et la synchronisation réelle restent séparés. Le registre C4 reste la référence des réserves. Les neuf leçons attendent le visa pédagogique. Aucun raccordement de la vitrine ou modification de droits dans ce lot.
