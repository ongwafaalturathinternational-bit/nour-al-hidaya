# Work 019 — preuves techniques et fiches de recette

Deltas ciblés source/test inspectés pour chacune des dix PR. Résultats Firestore confirmés par la coordination, zéro échec et huit TODO préexistants pour chacune. Aucun déploiement ni recette distante attesté par cette revue.

| PR | Test ou code rapproché | Firestore | Suite métier |
|---|---|---:|---|
| #205 | Client local et preuve Finance multirévision consolidés | 482 | Protocole de recette, banc local hors des paquets |
| #206 | Mandat : séparation des profils, actes contrôlés et révision | 483 | Fiche R019-01 : preuve de mandat, expiration et révocation |
| #207 | Reconstruction, valeurs indisponibles distinguées des écarts | 482 | Fiche R019-03 : concordance à la date et à la révision |
| #208 | Courrier/GED : affectation, version, contrôle indépendant et refus hors périmètre | 484 | Fiche R019-01 : changer de pièce puis vérifier les visas |
| #209 | Nouvelle révision après remplacement, l’ancien historique reste consultable | 484 | Fiche R019-01 : preuve de signature et autorisation liées à la version |
| #210 | Consolidation des parcours GED/mandats et rapprochement | 484 | Rattacher les fiches précédentes au SHA effectivement servi |
| #211 | Portail authentifié, lecture par périmètre et séparation signature/autorisation/exécution testée aux règles | 487 | R019-01 : route fermée par défaut, vérifier disponibilité et rendu sur version de recette |
| #212 | Écriture assistée des dossiers et reçu; rejeu couvert avec données fictives | 484 | R019-02 : formulaire agent, routage et confirmation sur appareil à qualifier |
| #213 | Décomptes par support, transferts futurs et rapprochement; reconstruction des anciens formats | 485 | R019-03 : prouver parité montants et décomptes au registre; recalcul intégral maintenu |
| #214 | Transaction de remise, reçu unique, quantité et autorisation | 485 | R019-04 : interface agent et qualité des rapports; service sur émulateur |

## Fiches prêtes à exécuter

### R019-01 — Secrétariat, GED et Présidence · G11-01 / W016-01 à 04

- Préconditions : SHA et environnement attestés, profil SG, signataires fictifs habilités, contrôleur de pièce, exécutant et lecteur hors périmètre. Dossier fictif D-019, PV version 1, mandats M-A/M-B, pièce P-1.
- Déposer P-1, la faire contrôler, établir PV, signer avec deux fonctions, consulter les trois états, puis remplacer la pièce. Essayer une action d’exécution avant autorisation et après révocation.
- Attendu : aucun accès hors périmètre, pièce révisée à instruire, ancienne version consultable au profil autorisé, aucune exécution sans acte et pouvoir courant. Collecter écran avant/après, références de décision et motifs neutralisés.

### R019-02 — Intermédiation Nour · N11-01 / quatre contrôles hors connexion

- Préconditions : agent fictif affecté, bénéficiaire fictif sans courriel ni appareil, preuve de consentement lorsque requise, référence N-019.
- Créer une saisie assistée, interrompre la confirmation, reprendre sur le même compte, vérifier la référence, puis changer de session.
- Attendu : même reçu, un dossier confirmé, trace privée limitée au rôle. Le compte suivant ne relit pas le premier dossier; relever état local, serveur, identité fictive et reçu expurgé.

### R019-03 — Parité Finance · F11-01 / W016-05 et 06

- Préconditions : exercice fictif, banque et portefeuille distincts, registre et projection de même révision. Prévoir un transfert, un rapprochement et un dossier en attente.
- Recalculer, comparer montants et décomptes, puis examiner un jeu avec différence à même révision et un jeu d’une autre date.
- Attendu : valeur attendue, constatée, différence et motif par support. Une révision différente ne produit aucun écart comparable. Un écart bloque l’usage de la projection comme preuve; aucun changement d’état de clôture. Garder journaux, balance de travail et rapprochements séparés. Présentation SMT du 552 sous réserve.

### R019-04 — Remise et stock · O11-01

- Préconditions : lot L-019 de dix unités, agent affecté, bénéficiaire fictif avec référence protégée, rôle logistique.
- Remettre deux unités, simuler la perte de confirmation et reprendre avec la même référence. Vérifier le reliquat et comparer la vue logistique à celle de l’agent.
- Attendu : huit unités et un seul reçu; mouvement et solde cohérents; aucun nom ni donnée de bénéficiaire dans le registre logistique. Relever in/out, révisions et preuves anonymisées.

Pour chaque fiche : environnement [ ], SHA [ ], opérateur [ ], date [ ], attendu [ ], observé [ ], preuve [ ], résultat [ ]. Ces quatre fiches complètent les 11 parcours, 8 scénarios W016 et 4 contrôles hors connexion. Contrôles locaux Work limités aux modèles et aux chiffres fictifs; zéro essai distant effectué. #151, #152, #153 et DS003-A restent ouverts. Le contenu interne ff09942 n’est pas utilisé.
