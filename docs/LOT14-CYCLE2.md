# Lot 14 · Recette technique des campagnes

20 décembre 2026 · préproduction isolée · document de travail non adopté

Cette branche poursuit #312 sans modifier son paquet fonctionnel. Elle exige un émulateur Firestore local et des données fictives. Aucun connecteur de mutation distante. Les noms des collections d'achat et des réservations sont des propositions internes à la recette. Le service n'ouvre ni compte ni mandat. Aucune pièce réelle à joindre.

| Exigence | Contrôle ou réutilisation | Réserve avant ouverture |
|---|---|---|
| GOV-01 | T5. La référence du lot 14 comporte 11 constats, dont 04, 05, 09 et 11 réservés. Un avis préparé reste distinct du contrôle indépendant, du visa et de la décision. | Relire les 11 historiques avec un compte autorisé. Ne pas inférer un avis signé. Aucun changement automatique de droits. |
| GOV-02 | T4. Le contrôle du visa exige un acte identifié à la révision signée, un mandat actif à la date du service et un vérificateur distinct. Le scénario Courrier et GED existant invalide une pièce remplacée. | Raccorder la preuve de relance et l'échéance à la référence du courrier. Le précontrôle seul ne donne pas le droit d'émettre. |
| OPS-01 | T1. Conserver #311 pour les feuilles par projet. Le test refuse la consultation du lot Ramadan par le projet Tabaski même si le programme parent est commun. | Recette des deux tableaux de bord avec les profils réels habilités. |
| OPS-02 | T2. Réception de dix unités en transaction après relecture du budget réservé et contrôle de l'original. Deux appels concurrents créent un seul lot. Sortie de trois, retour vérifié de une, rejeu et refus de neuf. Solde de huit après deux mouvements. | Pas de fractionnement d'un achat en plusieurs livraisons dans ce scénario. Pas de mise à disposition distante. |
| OPS-03 | T3. Utiliser le registre #275, son lien et son historique. Refuser une écriture étrangère ou périmée. | Lier la pièce de retour à sa justification comptable si nécessaire. Un écart reste à solder par les personnes habilitées. |
| FIN-01 | T2 et T4. Achat approuvé, réservation révisée, preuve vérifiée par un tiers, contrôle du solde, refus de clôture non rapprochée. Les projections restent séparées selon #283. | Les justificatifs et habilitations proviennent ici de fixtures. Ne pas activer une clôture réelle ou déduire une dépense de la seule entrée physique. |
| OPS-04 | T6. Réutiliser la file Nour et la recette du registre avec interception des requêtes en FR, EN et AR. Préserver #258 et #276 pour le pointage assisté. | Vérifier la fermeture complète, le retour réseau et le changement de compte sur A12 physique. |
| GOV-03 | Reprendre la rédaction et les brouillons existants en V2.5. Aucun contenu privé dans les rapports de stock. | Confirmer reprise, export, visa et échéances par profil. |

## Reprise

Lancer la suite Firestore du dépôt sur émulateur, avec tests/field-distribution.rules.test.mjs. Le reçu d'origine décrit le mouvement initial. Après rejeu, lire le rapport révisé pour le solde actuel. Refuser une lecture de rapport périmée. Aucune modification de la configuration Firebase, aucun accès aux justificatifs réels et aucune diffusion du paquet de test en staging.
