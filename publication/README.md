# Publication Web de WAT Connect

Branche réservée `codex/publication-staging`. L’environnement GitHub `wat-connect-staging` doit être limité à cette seule branche. Ne lui associer aucun autre workflow. Conserver les deux paramètres Cloudflare dans ses secrets d’environnement. Garder la journalisation de débogage désactivée.

## Préparer un lot

Partir du dernier déploiement confirmé dans `base.json`. Ajouter les versions consécutives dans `releases.json` avec les empreintes GitHub du ZIP, les identifiants des artefacts qualifiés et des contrôles requis. Ajouter le manifeste de chaque version dans `qualification`. La répétition ne fabrique aucune ressource Web. Le fichier d’entrée Wrangler réexporte le serveur V50 depuis son chemin d’origine.

## Publier

Après revue du diff, mettre à jour uniquement `publication/ordre` avec un identifiant de lot inédit sur la branche réservée. Le workflow de publication ne reçoit aucune cible dynamique. Il vérifie les empreintes, le serveur, les liaisons et le déploiement précédent. Toute divergence interrompt la publication. Un échec de réception provoque le retour à la version précédente si la version courante est toujours la nôtre.

## Reprendre

En cas de coupure, lire le dernier déploiement actif et les résultats du job. Une version active déjà reconnue est réceptionnée avant la suite. Si une version inactive du même lot existe, examiner la cause de l’arrêt avant toute nouvelle décision. Ne pas forcer une réactivation. Après réception complète, consigner la version Cloudflare, mettre à jour la base avec `adapter` à true et retirer les lots reçus de la liste. Les artefacts GitHub sont temporaires. En cas d’expiration, restaurer la copie chiffrée et conserver l’empreinte qualifiée avant de réapprovisionner la publication. Ne jamais verser une clé de restauration dans le dépôt.
