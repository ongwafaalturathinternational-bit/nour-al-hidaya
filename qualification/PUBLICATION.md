# Relève technique · V80 puis V81

Les deux candidats utilisent le serveur V50. Le point de retour initial est la V79. Les PR restent en brouillon. Aucun paquet ne doit être envoyé avec la configuration statique seule.

1. Utiliser exclusivement un environnement approuvé pour Wrangler ou GitHub Actions disposant de l’autorisation de publication pour le Worker wat-connect-staging. Suspendre si cet accès manque. Ne jamais placer une valeur d’authentification dans le dépôt, les arguments, les journaux ou un rapport.
2. À chaque version, reprendre le paquet GitHub qualifié et son empreinte SHA-256 consignés dans qualification/REPRISE.md. Ne pas reconstruire. Comparer la révision du paquet et vérifier le prédécesseur actif avant publication.
3. Préparer la version avec le serveur existant, en conservant les 31 modules, la compatibilité, la configuration des ressources, les liaisons et les paramètres. Ne pas activer en cas de différence hors des fichiers Web attendus. Conserver la version précédente pour le retour arrière.
4. Après activation, vérifier les fichiers publics avec le manifeste correspondant dans qualification, y compris les URL avec révision. Contrôler la réponse anonyme 401 de la sonde et le 404 du relais de campagnes. Revenir à la version précédente en cas de régression confirmée. Attendre la réception V80 avant V81.

## Exploitation après V81

Le workflow livraison-wat.yml utilise les secrets de l’environnement wat-connect-staging sur la branche codex/publication-staging. Renouveler le jeton avant le 29 mars 2027 depuis un poste de confiance. Le droit Workers Scripts Edit couvre le compte. Préserver la restriction de branche et réserver son écriture aux responsables autorisés.

Pour le lot suivant, reporter dans publication/base.json la dernière version reçue, son commit Web, son identifiant Cloudflare et adapter à true. Ajouter le manifeste qualification/Vn.sha256 et indiquer dans publication/releases.json les versions consécutives, commits, identifiants des artefacts, empreintes et exécutions de qualification. Conserver les anciens manifestes. Modifier publication/ordre dans le commit de livraison dont le titre commence par « Livraison ». Le workflow contrôle les paquets sans reconstruction et vérifie le dernier dépôt Wrangler avant chaque activation.

Le contenu de script renvoyé par Cloudflare correspond au dernier dépôt. Le trafic effectif se lit dans deployments. Si un dépôt est resté inactif, examiner la cause et indiquer son identifiant exact dans inactive uniquement pour une version jamais activée et conforme. Après un retour arrière, toute reprise nécessite une analyse distincte. En cas de régression, utiliser Deployments du seul Worker de staging pour revenir au dernier identifiant reçu, puis vérifier son manifeste. Ne pas relancer la file à l’aveugle.

Pour reprendre le manifeste du lot précédent lorsque les mêmes ressources sont concernées, pousser la nouvelle base et la file dans un commit commençant par « Manifeste ». Reporter les lignes WEB-SHA256 du job manifest dans qualification/Vn.sha256 sans le préfixe. Inclure tout nouveau fichier modifié avant la livraison.

### Reprise après interruption à partir de V104

Si Wrangler s’arrête avant la confirmation, utiliser la commande de publication protégée avec un ordre inédit commençant par « État seul · ». Ce mode vérifie la version active de référence et recherche un unique candidat correspondant au lot préparé. Il ne téléverse et n’active rien. Si la version inactive est confirmée, consigner sa référence publique dans le champ inactive du lot puis lancer la reprise. Les contrôles exigent le dernier candidat, jamais déployé dans l’historique consultable, le message exact, les modules, les paramètres et les liaisons inchangés. En cas de divergence, ne pas forcer. Après un téléversement réussi, le mécanisme attend désormais la visibilité du candidat par lectures successives sans répéter le téléversement.
