# Recette locale du circuit de réunion

Le scénario fictif suit les pièces d’une réunion, la préparation du procès-verbal, le contrôle des deux signatures, l’acte distinct d’autorisation et la trace d’exécution. Le tableau de suivi affiche séparément les trois états.

Avec Java, les dépendances de test Firebase du workflow Firestore et l’émulateur local, lancer cette commande depuis le dépôt.

```sh
npx firebase emulators:exec --only firestore --project demo-wat-connect "node scripts/governance-recipe.mjs"
```

Ouvrir l’adresse locale imprimée dans le terminal et suivre les boutons dans l’ordre. L’émulateur attribue un espace de données fictives distinct à chaque lancement. La page de recette est servie sur la boucle locale et se trouve hors des fichiers sélectionnés pour le web et l’APK. L’habilitation et les actes de cet exercice ont une portée fictive.

La suite Firestore exerce le parcours via HTTP. Elle vérifie le refus d’un accès sans origine locale, la préparation avec pièces manquantes et la séparation entre le PV signé et l’autorisation d’exécution.

L’écran **Mandats et délégations** propose des profils fictifs. Préparer un dossier au Secrétariat, contrôler les pièces depuis la réunion, instruire le dossier avec le profil Autorité et l’appliquer depuis le profil Administration. Le titulaire peut se récuser pour le dossier de réunion, et l’autorité peut révoquer le pouvoir. Les anciennes révisions restent en historique. L’alerte d’échéance affichée utilise une référence de recette et une échéance. Les paramètres de rôle, de délai et de périmètre illustrent le scénario W016-01.
