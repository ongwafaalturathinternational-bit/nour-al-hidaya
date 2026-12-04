# Registre sécurisé des comptes d'équipe

## Objectif

Le registre `staffAccess/{uid}` devient la source d'autorité pour reconnaître un membre de l'équipe WAT. Il est séparé du profil apprenant `users/{uid}`. L'identifiant du document doit être exactement le Firebase Authentication UID du titulaire.

## Schéma de document

Exemple de structure à créer manuellement dans Firebase Console pour un compte autorisé :

```json
{
  "displayName": "Nom confirmé du membre",
  "email": "adresse-professionnelle-ou-personnelle-confirmee@example.org",
  "role": "formateur",
  "active": true,
  "scopes": ["nour-al-hidaya:p1"],
  "createdAt": "Firestore Timestamp",
  "updatedAt": "Firestore Timestamp"
}
```

Règles de données :
- `displayName` : nom validé par WAT.
- `email` : doit correspondre à l'adresse du compte Firebase Authentication.
- `role` : un seul rôle principal au démarrage; les délégations multiples seront modélisées explicitement plus tard.
- `active` : booléen. Passer à `false` suspend l'accès métier sans supprimer l'historique.
- `scopes` : liste de périmètres attribués, par exemple `nour-al-hidaya:p1`, `programme:ramadan` ou `organisation:administration`. Ne pas utiliser `*` ou `all` par facilité.
- `createdAt` et `updatedAt` : horodatages Firestore.

## Identifiants de rôles

Rôles historiques du prototype pédagogique :
- `agent`
- `formateur`
- `parrain`
- `responsable`
- `coordonnateur`
- `bureau`

Rôles institutionnels à introduire progressivement, après définition des permissions de chaque module :
- `president`
- `responsable_administratif`
- `responsable_financier`
- `commissaire_aux_comptes`
- `administrateur_systeme`

Un rôle institutionnel n'est pas automatiquement équivalent à un rôle pédagogique. Les permissions détaillées devront être vérifiées dans les règles Firestore, pas seulement masquées dans l'interface.

## Procédure provisoire de provisionnement

Cette procédure est réservée au propriétaire ou à un administrateur de confiance du projet Firebase. Elle ne doit pas être proposée comme une fonction libre dans l'application.

1. Vérifier l'identité du membre, sa fonction et son autorisation institutionnelle.
2. Créer son compte Firebase Authentication avec son adresse e-mail exacte.
3. Faire vérifier son adresse e-mail.
4. Récupérer le Firebase UID du compte.
5. Dans Firestore, créer `staffAccess/{UID}` avec les champs ci-dessus.
6. Vérifier le rôle, le périmètre et l'état actif avant toute remise des accès.
7. Pour suspendre l'accès, mettre `active: false`; ne pas supprimer le document ni les données historiques.
8. Consigner hors de l'application qui a autorisé et réalisé le changement, jusqu'à ce qu'un journal d'audit serveur soit disponible.

Ne jamais demander au membre de créer lui-même son document `staffAccess`. Les règles interdisent volontairement toute écriture cliente dans cette collection.

## État technique actuel

- Les règles de la branche de travail autorisent uniquement la lecture du document d'accès correspondant au UID connecté.
- Les listes de documents sont interdites.
- La création, la modification et la suppression par client sont interdites.
- Les fonctions `activeStaff()` et `staffHasRole(role)` sont des primitives de sécurité préparatoires. Elles ne donnent encore aucun droit sur les collections métier.
- Aucun écran d'administration de comptes d'équipe n'est activé.
- Les identifiants et codes des acteurs de démonstration dans l'ancien prototype ne sont pas des comptes réels et ne doivent pas être utilisés en production.

## Contrôles obligatoires avant ouverture des modules

1. Un apprenant ne peut pas lire le document d'accès d'un autre UID.
2. Un membre d'équipe ne peut pas lire le document d'accès d'un autre UID.
3. Un utilisateur ne peut ni créer ni modifier ni supprimer son propre document d'accès.
4. Un utilisateur sans document d'accès est refusé.
5. Un compte avec `active: false` est refusé.
6. Un compte actif n'obtient que les permissions de son rôle et de ses périmètres.
7. Un rôle inconnu ou un périmètre non attribué ne donne aucun accès.
8. Les données pédagogiques privées d'un apprenant restent invisibles aux autres apprenants et aux rôles qui n'en ont pas besoin.

**Important :** les règles préparatoires de cette branche ne sont pas déployées dans Firebase. Il faut les compiler et exécuter les tests positifs et négatifs avant toute publication. La connexion réelle des membres d'équipe et les présences synchronisées restent bloquées jusqu'à la livraison complète de cette étape.

## Point d’entrée de recette des comptes

Sur les deux émulateurs du projet demo-wat-connect, le point d’entrée reçoit les commandes de création, de remise, d’acceptation et de changement d’habilitation. Le contexte de session vient du vérificateur injecté. Les droits courants, le mandat, la révision et l’adresse de remise restent contrôlés par le service. Le corps de requête ne peut fournir ni attestation, ni identité d’opérateur, ni adresse de remise. Les réponses privées portent sur le statut ou le reçu et sont exclues du cache HTTP.

La recette automatisée utilise Firebase Auth local et Firestore local. L’attestation applicative et le canal de remise sont fictifs. L’ouverture du parcours distant exige la qualification d’App Check, du canal confidentiel et des profils autorisés.

## Parcours navigateur sur comptes fictifs

Avec les dépendances de test installées, lancer les deux émulateurs et le banc local.

```sh
npx firebase emulators:exec --only firestore,auth --project demo-wat-connect "node scripts/staff-accounts-recipe.mjs"
```

Ouvrir l’adresse locale affichée. Dans Gestionnaire, préparer le compte puis remettre l’invitation dans la boîte fictive. Dans Titulaire, vérifier l’adresse puis accepter. Revenir dans Gestionnaire pour activer puis suspendre l’habilitation. Avant l’acceptation, la commande d’activation doit être refusée. Répéter l’acceptation pour vérifier que le même reçu est restitué. Conserver le même onglet pendant le parcours.

Seul le titulaire peut ouvrir sa boîte avec sa session. Le code de vérification reste dans l’émulateur et dans le canal simulé. Les identifiants de tentative du gestionnaire sont conservés dans l’onglet pour permettre un rejeu. Les jetons de session ne sont pas persistés. Le banc est exclu des paquets web et Android.

## Qualification de l’attestation Web et Android

La sonde GET /api/staff/recipe/app-check vérifie une session Auth et un jeton App Check avec le vérificateur serveur de staging. Elle ne retourne que la plateforme reconnue et exclut la réponse du cache. Le chemin est fermé tant que WAT_ENABLE_APPCHECK_PROBE n’est pas activé dans l’environnement de recette. La sonde n’effectue aucune écriture.

| Plateforme | Fournisseur à qualifier | Preuve attendue |
| --- | --- | --- |
| Web PC | Fournisseur Web approuvé pour l’application de staging et son origine de recette. | Session vérifiée, attestation de l’application Web autorisée et retour web de la sonde. |
| Samsung A12 | Fournisseur Android approuvé pour l’application de staging et la signature du paquet distribué. | Attestation Android native et retour android de la sonde. Un jeton Web dans la WebView ne suffit pas pour cette preuve. |

Le client de sonde accepte un lecteur de jeton de plateforme. Le build Web de staging expose `WATFirebase.probeWebAppCheck()` sur le domaine dédié lorsqu’il reçoit la clé publique de site `WAT_APPCHECK_WEB_SITE_KEY`. Le paquet courant reste livré sans cette clé. Après autorisation, utiliser la clé du fournisseur reCAPTCHA Enterprise approuvé pour cet hôte. La sonde Web charge le SDK Firebase App Check à la demande d’une session à adresse vérifiée. Elle refuse le mode debug et la WebView native. Le résultat peut être consigné sans journaliser les jetons.

Sur Android, la sonde doit recevoir l’attestation du SDK Android par l’intégration native qualifiée. Le client et la sonde serveur sont testés avec des réponses simulées. Le pont natif et les attestations réelles des deux plateformes restent à qualifier. [Fournisseur Web](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider) [Protection des appels Android](https://firebase.google.com/docs/app-check/android/custom-resource)

L’archive Android de recette inclut une preuve issue de la vérification de l’APK final. Elle associe la révision Git, l’identifiant Android isolé, le SHA-256 de l’APK et le SHA-256 de son certificat. Comparer cette preuve à l’APK remis et à la signature prévue pour la distribution de staging avant tout enregistrement Firebase. La signature de débogage peut changer entre constructions. La fiche de recette App Check doit suivre la signature réellement approuvée pour le canal retenu. [Vérification Android](https://developer.android.com/tools/apksigner) [Configuration Play Integrity](https://firebase.google.com/docs/app-check/android/play-integrity-provider)

Les opérations distantes nécessitent un accord distinct pour l’enregistrement Android, les fournisseurs de staging et l’ouverture de la sonde sur l’hôte de recette. Effectuer le test avec un compte fictif autorisé. Relever le SHA, le statut et la plateforme sans enregistrer les jetons. Tester aussi l’absence d’attestation et le rejet d’une session révoquée avant décision sur les services protégés. [Vérification côté serveur](https://firebase.google.com/docs/app-check/custom-resource-backend)
