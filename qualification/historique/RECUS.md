# Nour · Rapprochement des reçus d’inscription assistée

Dans **Admissions Nour → Registre du groupe → Rapprocher un reçu du registre**, utiliser les références du groupe et de l’inscription. Elles sont préremplies après réception si le mandat autorise la lecture. Pour un reçu plus ancien, saisir les deux références. Choisir **Vérifier dans ce groupe**.

- Un reçu atteste la prise en compte initiale. Seul le statut lu dans le groupe indique si le dossier est admis. Aucune présence ou décision n’est créée par cette vérification.
- En cas de coupure pendant l’envoi, garder l’onglet ouvert. **Reprendre à l’identique** conserve les champs et la référence de l’opération en mémoire dans la session. Effacer la saisie locale n’annule rien sur le serveur.
- Si une référence manque, si l’accès est refusé ou si la consultation est interrompue, ne pas recréer le dossier. Faire vérifier les références sous mandat. La lecture paginée s’arrête après 50 pages au maximum et signale une indisponibilité si la recherche reste incomplète.

## Périmètre de reprise

#183 · Le serveur compare l’empreinte de l’opération, le périmètre de l’inscription et la présence des dossiers bénéficiaire avant de restituer un reçu. V92 ajoute le rapprochement indépendant de la référence avec le statut visible dans le groupe.

#212 · Le service conserve le contrôle du consentement et l’écriture atomique. V92 réutilise les mêmes données après réponse incertaine, sur action explicite, sans persistance locale supplémentaire.

Les empreintes de registration-service.js, firestore-rest.js et index.js correspondent au manifeste V50. Recette ciblée avec interception réseau intégrale par python3 scripts/recette-nour-registre.py --receipt. Aucun compte, consentement ou dossier distant créé. La publication Web ne démontre ni l’activation de tous les mandats ni une admission réelle. Aucun import des branches historiques.

[PR #371](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/371) · [Réception V92](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52670209899) · 391568f9-30b8-45f4-899e-8e0fccbc8e5c.
