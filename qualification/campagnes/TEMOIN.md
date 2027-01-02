# C8-TX-01 · Guide du témoin désigné

Cette trousse sert à examiner hors ligne les preuves déjà obtenues sur un périmètre autorisé. Elle ne lance aucun essai, ne supprime aucun fichier et ne signe aucun document. Utiliser Node.js 24 sur le poste privé. Ne jamais déposer de pièce nominative ou de secret dans GitHub.

1. Décompresser la trousse sur le support privé et comparer ses fichiers à SHA256SUMS. Conserver les originaux séparément. Les noms des pièces et les conditions de rétention figurent dans DOSSIER.md.
2. Réunir les pièces anonymisées dans un répertoire privé nommé entree. Conserver la référence du témoin déjà désigné. Confirmer directement la source, l’isolement de l’hôte, les destinations, les heures UTC et les règles de conservation des quatre canaux.
3. Depuis le répertoire de la trousse, utiliser un nom de sortie neuf. Exécuter les commandes dans l’ordre. S’arrêter au premier échec et écarter toute sortie partielle.

```
node assembler.mjs entree revue
node fiche159.mjs revue
```

4. Comparer les 19 pièces référencées avec les sources indépendantes. Contrôler la recherche après rétention, la possibilité de restauration et les sauvegardes externes. Une trace absente ne prouve pas sa suppression. Toute durée supérieure à la durée autorisée ou à sept jours impose une réserve.
5. Reporter dans le procès-verbal séparé les empreintes du dossier examiné, la date, le périmètre, les limites et les conclusions du témoin. Conserver sa signature et les preuves sous garde privée. Transmettre uniquement les références non sensibles à la Coordination.

Une sortie réussie confirme la cohérence documentaire contrôlée par les scripts. La décision présidentielle d’ouverture reste distincte.

## Remise au témoin et contrôle au retour

Dans la trousse V163, après assemblage et avant transmission physique sous garde, lancer hors ligne `node garde163.mjs revue`. Reporter l’empreinte sur le bordereau de remise conservé séparément et demander au témoin de l’inclure dans son PV. Elle lie exactement les 29 fichiers lus, y compris les paramètres de rétention, les mandats, les quatre relevés et leurs pièces.

Au retour, obtenir par canal indépendant l’empreinte SHA-256 du PV signé auprès du témoin déjà désigné. Exécuter `node garde163.mjs revue EMPREINTE_REMISE chemin/constat-signe.pdf EMPREINTE_PV`. Ne jamais recalculer les références attendues sur les fichiers à contrôler. Vérifier séparément la signature, l’identité, la référence de remise citée, les réserves et les observations. Aucun PV ou identifiant personnel dans GitHub. Cet outil ne fournit aucune preuve externe à lui seul et ne lève pas C8-TX-01.
