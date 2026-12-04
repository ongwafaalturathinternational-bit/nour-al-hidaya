# Synchronisation pédagogique Nour Al-Hidaya

Base technique `6283af3`. Lorsqu’un retour réseau, une reprise de session ou une nouvelle saisie déclenchaient des envois simultanés, une file réécrite depuis un ancien instantané pouvait effacer les entrées ajoutées entre-temps.

Le traitement est désormais séquentiel pour chaque file et compte dans une instance de l’application. Après confirmation, il relit la file locale et retire uniquement le contenu confirmé. Une entrée modifiée ou refusée reste disponible pour la reprise. Le changement de session interrompt le traitement après l’écriture en cours. Les clés de stockage, les collections Firestore et les formats existants restent compatibles.

Les tests locaux reproduisent l’ajout d’un nouvel élément et le remplacement d’une note pendant un envoi, puis le refus d’écriture et le changement de session. L’architecture sépare la gestion de la file des écritures Firestore et du rendu, pour faciliter la future intégration d’interfaces approuvées.

Les tests du ticket #151 couvrent les lectures indisponibles, les files corrompues et la reprise après récupération, sur les deux files. Les simulations à deux contextes couvrent la coordination avec Web Locks et la conservation d’une saisie plus récente lors d’une confirmation tardive sans Web Locks.

Pour la recette navigateur, comparer les résultats dans les deux configurations. Sur le même compte fictif, modifier la même réflexion depuis deux onglets et vérifier la file locale puis la valeur après rechargement en ligne. Relever séparément l’ordre des confirmations et la valeur finale Firestore. Sans Web Locks, le contrôle local du retrait ne garantit pas l’ordre des écritures côté serveur.

La recette sur téléphone et la confirmation des écritures avec des comptes autorisés dans `wat-connect-staging` restent à exécuter.

La directive du Président suspend toute création et intégration de maquettes. Les propositions graphiques précédentes sont archivées par conservation des fichiers et branches existants. Aucun travail graphique n’est inclus ici.

## Repli entre onglets sans Web Locks

Sur un navigateur disposant d’IndexedDB, un bail renouvelé pendant l’envoi donne à un onglet le droit de vider une file Nour. Le bail expire au bout de deux minutes sans renouvellement. La suppression d’une saisie confirmée vérifie le titulaire du bail dans la même transaction locale que le retrait. Les saisies nouvelles et celles d’un autre compte restent dans leurs files. Le bail ne stocke aucun contenu pédagogique.

Si la coordination est indisponible, la synchronisation suspend l’envoi et conserve les données locales. La reprise après une fermeture ou une panne peut retenter une écriture dont l’accusé n’a pas été reçu. L’essai Chrome PC impose l’absence de Web Locks et utilise un transport fictif. Il ne remplace pas la recette Android ou la qualification d’un accusé distant.

## Accusé d’écriture après interruption en staging

Une écriture de progression ou de saisie pédagogique et son reçu partagent une transaction. Le reçu contient la référence, l’empreinte de la tentative et sa date serveur. Seul le titulaire vérifié peut le lire par identifiant. Après une perte d’accusé, le navigateur retrouve le reçu et relit l’état courant, y compris si une saisie ultérieure a déjà remplacé le contenu. Les files préexistantes reçoivent un identifiant avant leur premier envoi avec reçu. Une ancienne tentative effectuée avant cette migration peut rester indéterminée.

La recette navigateur exige le projet wat-connect-staging, les règles qualifiées pour ce candidat et l’activation explicite de WAT_ENABLE_NOUR_WRITE_RECEIPTS dans le contexte de recette autorisé. Aucun changement ne doit être appliqué à Firestore distant au cours des tests locaux. Le mode transactionnel ajoute un reçu et une lecture par tentative. Relever le volume observé et la conservation nécessaire avant toute ouverture. Le scénario émulateur vérifie le rejeu après une écriture plus récente et la confidentialité des reçus.

## Lecture engagée avant un acquittement local

Retarder la lecture d’une progression ou d’une saisie pédagogique dans un onglet et synchroniser sa file pendant l’attente, dans cet onglet ou dans un autre. Après modification de la file, une seule lecture serveur supplémentaire peut remplacer la réponse devenue ancienne. Si la session ou la file change de nouveau pendant cette lecture, l’écran conserve les données déjà restaurées et réapplique les saisies encore en attente.
