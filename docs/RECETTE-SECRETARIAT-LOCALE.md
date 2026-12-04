# Recette locale du circuit de réunion

Le scénario fictif suit les pièces d’une réunion, la préparation du procès-verbal, le contrôle des deux signatures, la vérification de l’acte d’adoption et celle de l’acte d’autorisation, puis l’enregistrement de l’exécution. Le tableau de suivi affiche séparément les quatre états.

Avec Java, les dépendances de test Firebase du workflow Firestore et l’émulateur local, lancer cette commande depuis le dépôt.

```sh
npx firebase emulators:exec --only firestore --project demo-wat-connect "node scripts/governance-recipe.mjs"
```

Ouvrir l’adresse locale imprimée dans le terminal et suivre les boutons dans l’ordre. L’émulateur attribue un espace de données fictives distinct à chaque lancement. La page de recette est servie sur la boucle locale et se trouve hors des fichiers sélectionnés pour le web et l’APK. L’habilitation et les actes de cet exercice ont une portée fictive.

La suite Firestore exerce le parcours via HTTP. Elle vérifie le refus d’un accès sans origine locale, la préparation avec pièces manquantes et le refus d’exécuter une décision adoptée tant que son autorisation reste à vérifier. Elle vérifie aussi que le retrait de la pièce d’autorisation bloque une nouvelle exécution et conserve la trace existante.

L’écran **Mandats et délégations** propose des profils fictifs. Préparer un dossier au Secrétariat, contrôler les pièces depuis la réunion, instruire le dossier avec le profil Autorité et l’appliquer depuis le profil Administration. Le titulaire peut se récuser pour le dossier de réunion, et l’autorité peut révoquer le pouvoir. Les anciennes révisions restent en historique. L’alerte d’échéance affichée utilise une référence de recette et une échéance. Les paramètres de rôle, de délai et de périmètre illustrent le scénario W016-01.

L’écran **Courrier et GED** permet d’affecter la pièce fictive au contrôle indépendant, de la vérifier ou de la retourner, de l’archiver et de déposer une nouvelle version. Le test W016-02/03 vérifie la conservation de l’ancienne version et le blocage de l’exécution fondée sur le PV antérieur. Le contenu saisi appartient au banc local de recette; son stockage en mémoire est limité à la session de recette.

Après le contrôle de la pièce de remplacement, revenir à la réunion et préparer une nouvelle révision du PV. Contrôler les nouvelles signatures, puis les pièces d’adoption et d’autorisation propres à cette révision. Les signatures et actes de l’ancienne révision sont conservés avec elle.

## Restitution des décisions dans le portail institutionnel

La consultation en lecture seule distingue le PV signé, la preuve d’adoption dont l’original a été vérifié, l’autorisation d’exécution et la trace enregistrée. L’état de la preuve est non vérifié tant que le portail ne dispose pas d’une référence reliée et contrôlée pour la séance courante. Une preuve d’adoption vérifiée ne déclenche aucune action.

Une autorisation contrôlée peut être à venir, en vigueur, expirée ou retirée. La trace d’une exécution antérieure reste visible après expiration ou retrait si elle correspond à la même décision. La restitution exclut les références d’originaux, les identités et les empreintes. Les périmètres et les restrictions d’environnement existants continuent de s’appliquer.

Lorsque l’adoption figure séparément au registre, la consultation et la commande d’exécution exigent la même référence d’adoption, sa version et son empreinte, ainsi qu’une pièce d’autorisation contrôlée. Un autre original d’adoption, même vérifié et lié à la même séance, laisse l’autorisation en attente. La suite sur émulateur vérifie également qu’aucune trace d’exécution n’est écrite dans ce cas.
