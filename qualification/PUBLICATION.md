# Relève technique · V80 puis V81

Les deux candidats utilisent le serveur V50. Le point de retour initial est la V79. Les PR restent en brouillon. Aucun paquet ne doit être envoyé avec la configuration statique seule.

1. Utiliser exclusivement un environnement approuvé pour Wrangler ou GitHub Actions disposant de l’autorisation de publication pour le Worker wat-connect-staging. Suspendre si cet accès manque. Ne jamais placer une valeur d’authentification dans le dépôt, les arguments, les journaux ou un rapport.
2. À chaque version, reprendre le paquet GitHub qualifié et son empreinte SHA-256 consignés dans qualification/REPRISE.md. Ne pas reconstruire. Comparer la révision du paquet et vérifier le prédécesseur actif avant publication.
3. Préparer la version avec le serveur existant, en conservant les 31 modules, la compatibilité, la configuration des ressources, les liaisons et les paramètres. Ne pas activer en cas de différence hors des fichiers Web attendus. Conserver la version précédente pour le retour arrière.
4. Après activation, vérifier les fichiers publics avec le manifeste correspondant dans qualification, y compris les URL avec révision. Contrôler la réponse anonyme 401 de la sonde et le 404 du relais de campagnes. Revenir à la version précédente en cas de régression confirmée. Attendre la réception V80 avant V81.
