# V94 · Contrôle du journal et reprise Nour

## Trésorerie et contrôle financier

Dans **Finance → Contrôle du journal et des rapprochements**, sélectionner l’exercice. Déplier **Voir les éléments du journal** sur la ligne concernée. Les neuf indicateurs donnent accès aux lignes qui composent le calcul actuel. Le net soustrait les dépenses et exclut les apports en nature.

Sous le rapprochement, déplier **Mouvements du compte**. La liste inclut l’ouverture et les mouvements monétaires validés de ce compte jusqu’au jour du relevé inclus, même sur les exercices antérieurs. Chaque transfert indique les deux comptes, la direction et la référence disponible. À date égale, le tri est par référence, sans prétendre établir l’heure d’enregistrement.

Choisir **Consulter l’opération et sa pièce** pour retrouver le détail et comparer le justificatif lorsque son empreinte est disponible. Un écart avec l’archive ne suffit pas à désigner l’écriture qui aurait changé. Aucune mutation, signature ou clôture dans cette consultation.

[PR #373](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/373) · recette isolée par node scripts/recette-controle93.cjs --journal. Vérification du solde avec report antérieur, transferts dans les deux sens, exclusion des autres comptes et des mouvements postérieurs, neuf ventilations, accès à la pièce et invalidation après changement d’exercice.

## Nour hors connexion

Les fonctionnalités suivantes étaient intégrées. Leur présence est établie par comparaison du code dans le paquet et par les scénarios de tests/offline-sync.test.mjs du [workflow Firebase](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52672635302).

| Contribution | Scénario couvert |
|---|---|
| #109 | Progression lente et reprise indépendante des saisies pédagogiques avec Promise.allSettled |
| #108 | Lecture distante refusée et reprise des deux files en ligne |
| #107 | Restauration du quiz avant lecture indisponible |
| #106 | Restauration du devoir malgré l’échec de lecture |
| #105 | Devoir en attente jusqu’à confirmation |
| #104 | Refus de stockage local sur les deux files |

Ces références attestent la présence des fonctions dans la V94 Web. Aucun nouvel essai physique Android ni restauration de branche.

[Réception V94](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52672987524) · 5f1892cb-dc38-4433-a78e-9c046a51c15b. Tests 345, 350, 351, 352, 353 et 357 réussis pour #104 à #109.
