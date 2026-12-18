# WAT — Nour Al-Hidaya : opérations de recette 01
Base : version 27 en service, lecture effectivement confirmée le 18 décembre 2026.
Candidat non déployé. Aucun changement des 48 ressources statiques ni des modules institutionnels.
## Étape A : préparation autorisée
Téléverser WAT-Nour-Operations-01-Preparation.py dans Cloud Shell, puis exécuter :
```sh
python3 ~/WAT-Nour-Operations-01-Preparation.py
```
Taper NOUR ECRITURE. Ne pas relancer si un arrêt est signalé.
Le rôle watNourRecipeWrite a cinq seules permissions : firebaseauth.users.get,
datastore.databases.get, datastore.entities.get, datastore.entities.create,
datastore.entities.update. IAM permet les accès aux documents de la base staging,
pas seulement à un groupe. Les contrôles applicatifs imposent les deux UID,
les périmètres canoniques, les scopes, la séparation des acteurs, App Check,
et un nom de recette et des adresses exclusivement example.invalid.
La préparation modifie seulement les deux habilitations du compte de lecture fictif,
crée un second compte fictif et ses trois documents, sans prolonger l'affectation.
Pas de suppression, pas de clé créée par le script, pas de coût de facturation activé.
## Étape B : après résultat de la préparation
Créer une clé JSON uniquement pour wat-staging-nour-write avec le consentement de la Présidence.
Ajouter les bindings suivants à une version NON DÉPLOYÉE de wat-connect-staging :
- WAT_LEARNING_WRITE_CLIENT_EMAIL (texte) : wat-staging-nour-write@wat-connect-staging.iam.gserviceaccount.com
- WAT_LEARNING_WRITE_PRIVATE_KEY (secret) : clé privée du compte dédié
- WAT_REGISTRATION_HMAC_HEX (secret) : valeur nouvelle de 32 octets aléatoires en hexadécimal (64 caractères)
Ne transmettre aucune clé ni identifiant secret dans ChatGPT, GitHub ou captures.
Conserver les secrets et bindings institutionnels et de lecture.
Ne pas remplacer la configuration active, ne pas activer les écritures avant validation du paquet.
## Étape C : publication après autorisation distincte du SHA256
Sur wat-connect-staging exclusivement, conserver version 27 et précédentes.
Conserver les assets à l'identique. Activer WAT_NOUR_RECIPE_WRITE=true, puis
WAT_ENABLE_NOUR_CONSENT_CAPTURE=true, WAT_ENABLE_NOUR_CONSENT_VERIFY=true,
WAT_ENABLE_ASSISTED_INTAKE=true, WAT_ENABLE_ADMISSION_DECISION=true.
Conserver les deux flags de lecture. Toutes les autres mutations sont bloquées par le bridge.
Sonde HTTP : refus sans Auth et App Check, lecture inchangée.
## Étape D : recette physique
Ouvrir /nour-admissions sur deux profils Chrome ou navigateurs distincts.
Agent : nour-recette-20261218-02@example.invalid. Vérificateur : nour-recette-20261218-01@example.invalid.
1. Agent : consigner un consentement fictif pour RECETTE NOUR A, e-mail vide, groupe NOUR-REC-20261218-01-GROUPE,
   preuve NOUR-REC-20261218-01-PREUVE-01 ; laisser la fenêtre ouverte pour conserver l'identifiant d'opération.
2. Vérificateur : saisir la référence de consentement renvoyée, mêmes nom/groupe/e-mail vide,
   date d'expiration fictive prochaine ; vérifier.
3. Agent : utiliser le formulaire d'inscription prérempli et enregistrer. Noter la référence du dossier.
4. Vérificateur : ouvrir ce dossier nouvellement créé, puis Admettre. L'ancien dossier semé de lecture
   ne comporte pas de trace de soumission et ne doit pas faire l'objet d'une décision.
5. Registre : rechercher le groupe et constater l'état active. Tester actualisation, export et téléphone.
Ne jamais inscrire une personne réelle dans ce circuit de recette.
## Résultats
33 tests locaux réussis dont 3 nouveaux blocs ciblés : séparation des credentials, barrière
de périmètre, parcours complet et rejeu avec stockage fictif en mémoire. Ces tests ne prouvent
pas encore la transaction distante ou le CPU sous Workers Free. Script de préparation compilé et
annulation vérifiée ; exécution distante non réalisée. Aucun déploiement, aucune fusion.
Le module pédagogique (groupes/niveaux/enseignants/séances/présences) sera ouvert séparément après cette recette.

SHA256 paquet : 7ade6e166b0be30370e119b6110e4c0bfd269d7e627f5041779b75797b67d13e
