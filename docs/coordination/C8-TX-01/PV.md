# Procès-verbal technique anonymisé • 28 décembre 2026

Base métier de la [PR 328](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/328), révision `a964d9e1e98280e2f4b035418c33f0023d838b51`. Image locale sha256 `78c73b1d9ad70c0437f7b0f4cec0a2597945c1935d64474d7a0eaf2bdf0cb6f6`. Auth et Firestore officiels sur boucle locale du projet de démonstration. Aucun réseau externe dans le conteneur, aucun port publié, aucun volume hôte, système en lecture seule, espace de travail en mémoire, journal Docker désactivé. Limite de supervision de 300 secondes.

Le témoin logiciel est un processus Node distinct, sans import du service métier ni du SDK Firebase. Il relit les documents par REST sur l’émulateur. Il compare les empreintes des lots, reçus et réservations d’empreinte avant et après chaque refus. Il recalcule les empreintes depuis le scénario de référence et rapproche montants, achats approuvés, budgets réservés, détenteurs, références et quantités. Ce contrôle ne teste pas les règles d’accès d’un client réel.

| Résultat | Ramadan | Tabaski |
|---|---:|---:|
| Création puis rejeu | 1 + 1 | 1 + 1 |
| Lots / reçus / empreintes | 1 / 1 / 1 | 1 / 1 / 1 |
| Unités reçues et disponibles | 12 | 12 |
| Réservation fictive en XOF | 1 200 | 1 200 |

**19 refus sans mutation des trois collections contrôlées** dont 4 requêtes invalides, 6 accès refusés, 2 approbations manquantes, 4 preuves non vérifiées, 2 preuves modifiées et 1 conflit de reçu. Les deux campagnes couvrent la révocation, le retrait du bon, le remplacement de sa révision et l’altération de son contenu. Le conflit est exécuté sur une copie Ramadan.

Sortie du superviseur retranscrite, code de sortie 0

    Contrôle REST réussi. Conteneur supprimé.
    Refus contrôlés 19

L’absence du conteneur a été vérifiée après sortie. Aucun paiement, retrait, changement d’habilitation ou appel au staging. Le témoin utilise la même spécification de cas que le pilote. Il ne constitue pas une seconde expertise humaine. La vérification documentaire se fait avec `sha256sum -c SHA256SUMS` dans ce dossier. Les fichiers de laboratoire référencés restent dans la sauvegarde privée.
