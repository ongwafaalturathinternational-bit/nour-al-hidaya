# Aperçu interactif WAT Connect V2.5

Utiliser le paquet Web de recette de la PR #293 au SHA `02631f0c29926e5c20bb9e9b0936640473f777fe`. Le paquet conserve l’accueil V2.5 et la vitrine Welfare V22. [Paquet Web vérifié](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/49524916516/artifacts/16870672963).

Depuis la racine du dépôt, indiquer le dossier extrait. Firebase CLI, Java et Python sont nécessaires.

```powershell
firebase emulators:exec --only auth,firestore --project demo-wat-connect "python scripts/apercu-local-wat.py chemin-vers-le-paquet-extrait"
```

Ouvrir l’adresse d’accueil affichée par le lanceur. Le lien `/?animation=1` rejoue l’animation d’origine et affiche un bouton Passer. Le lien direct de connexion arrive sur le formulaire. Le lanceur vérifie le compte fictif auprès d’Auth avant de communiquer les identifiants. Le profil affiché sur le formulaire est déterminé par le compte et ses habilitations dans le projet `demo-wat-connect`. Garder les émulateurs ouverts pendant l’essai.

Pour consulter immédiatement les pages publiques, lancer `python scripts/apercu-local-wat.py chemin-vers-le-paquet-extrait --public`. La connexion et les données sont réservées au mode avec émulateurs.

## Parcours à essayer

1. Vérifier l’animation sur l’accueil. Ouvrir la loupe, chercher une rubrique et vérifier l’ouverture de cette rubrique dans la vitrine. Revenir à l’accueil, choisir une langue et se connecter avec le compte fictif.
2. Ouvrir Projets depuis l’espace Présidence. Créer un projet fictif, recharger la page et retrouver la fiche. Revenir à WAT Connect et ouvrir Activités.
3. Se déconnecter depuis l’espace institutionnel. Les routes privées qui requièrent App Check distant restent fermées sur cet aperçu.

## Préparation des routes privées

Le candidat contient déjà le frontal `workers/governance-api/src/staging-edge.mjs` et le service `workers/governance-api/src/staging-service.mjs`. La qualification CI couvre leur échange avec des adaptateurs fictifs et confirme le refus des hôtes d’émulation sur le service staging. La connexion et les modules Firestore déjà habilités peuvent être testés indépendamment.

Pour activer à distance, il reste à confirmer un runtime privé compatible avec Firebase Admin et à coût nul, puis à configurer la liaison privée `INSTITUTIONAL` et le routage prioritaire des seuls appels API, avec `ASSETS` pour les fichiers Web. Les deux côtés doivent vérifier le projet staging. L’autorisation de déploiement et de configuration, les applications App Check admises et le compte de recette habilité restent à établir. Qualifier d’abord la sonde App Check, puis ouvrir séparément la lecture et les brouillons. [Reprise Work et préconditions](./REPRISE-WORK-V22.md).
