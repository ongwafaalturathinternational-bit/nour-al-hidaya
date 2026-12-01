# Mise en service et traversée intermodules — Work 028

Complément au plan en [six livraisons Work 027](REPRISE-CODEX-WORK-027.md), à la [transmission Work 018–026](TRANSMISSION-CODEX-WORK-026.md) et aux [critères FIN-01–16](FINANCE-IMPLEMENTATION-WORK-026.md). Les preuves en données fictives sont des simulations documentaires. Dernière PR Codex relevée : #214. Les contributions de #211 à #214 exigent la preuve de leur présence dans le candidat commun retenu.

## Conditions de mise en service par module

| Module / livraison | Préparation possible | Autorisation, pièces ou visa | Recette et action bloquée en leur absence |
| --- | --- | --- | --- |
| Contexte et identités · L1 | Référentiels fictifs, rôles et comparaison des artefacts | SHA, environnement isolé attesté et profils de test autorisés | Test de session, révocation et séparation staging/production. Toute action réelle reste bloquée. |
| Secrétariat et gouvernance · L2 | Dossiers, ordres du jour, pièces en attente et projet de décision | Habilitation au périmètre, preuve originale et pouvoir effectif. Acte/exécution qualifiés séparément. | Tester dépôt, versions et révocations. Signature officielle, publication ou exécution interdites sans visa/acte. |
| Programmes, bénéficiaires, Nour et Khuddam · L3 | Programme et budget candidats, inscriptions fictives et plans de missions | Droits par service et affectation, données et canaux qualifiés. Visa de programme avant engagement. | Vérifier saisie assistée, dédoublonnage, révocation et reprise. Aucune collecte réelle ni activation de parcours non attesté. |
| Approvisionnement, stock et distribution · L4 | Spécifications, quantités cibles, stock fictif | Commande autorisée, réception indépendante, droits sur lot, pièce et décision. Visa sur la valorisation. | Tester stock insuffisant, retours, concurrence et rejeu. Aucun mouvement réel, commande ni diffusion sans conditions. |
| Finance · L5 | Prévision, reconstitution sur copie, calculs, réserves et exports de travail | Pouvoirs effectifs, supports institutionnels et pièces authentifiées pour les opérations concernées. Visa comptable pour régime, présentations incertaines et ouverture. | Parité des projections à mêmes date/révision/support; écart 500 en instruction. Exports définitifs, paiements et clôtures restent suspendus ou bloqués selon conditions. |
| Rapports par programme · L6 | Trame et rapport fictif; double contrôle de confidentialité | Valider résultats, pièces, signataire, destinataires et portée de diffusion | Parcours intégral sur candidat attesté. Un dossier modifié retourne au contrôle; publication dépend d’une décision. |

## Recette L6 préparée et simulée hors produit

[Jeu F28 fictif](fixtures/finance-intermodules-work-028.json). Programme → budget → financement → volontaires → bénéficiaires → approvisionnement → stock → distribution → comptabilité → rapport.

- Jeu fictif avec 20 000 FCFA encaissés. Achat de 10 kits à 1 200 et transport à 3 000. Trois volontaires affectés, dix dossiers validés, huit remises justifiées. Attendu : dépenses 15 000, reliquat de financement 5 000, deux kits restant en stock, deux dossiers en attente. La valorisation indicative de 2 400 pour les deux kits suppose le coût unitaire du jeu; rapprocher séparément stock, dépenses payées et coût des distributions.
- Rejouer une remise exacte; refuser la quantité divergente pour la même clé et la sortie excédentaire; mettre un dossier déjà servi en instruction; refuser une action hors affectation et un engagement hors reliquat. Ces six situations ont été simulées hors produit.
- Saisir une fois les identifiants programme, ligne de budget, convention, dossier, mission, lot, pièce et reçu; faire dériver montants et quantités des journaux à la même révision. Contrôler l’éligibilité des dépenses, la capacité du lot, le rapprochement des versements, les droits à la confirmation et la présence des preuves. Le rapport copie les seules références réutilisables et les agrégats calculés.
- Preuves produit à recueillir : SHA, environnement, identités fictives des acteurs, journal des refus, état avant/après, reçu et références d’origine, contrôle rapport/journal/lot, exports selon périmètre, même résultat au rejeu. Tester la concurrence de deux confirmations et la révocation. La recette produit reste à exécuter.

## Contre-vérification des jeux F27

Sept jeux contre-vérifiés et huit cas limites exécutés sur données fictives. Aucun écart numérique avec les résultats F27. Le résultat F27-07 a deux étapes distinctes en SMT, conformément au modèle du JO OHADA, p. 435 (compte de résultat SMT) et p. 436 (note 3). En SN, voir p. 347.

- Recettes reconnues SN : 7 000. Charges SN : 2 000 réglées et 1 000 non réglées, soit 3 000. Résultat SN : 4 000.
- Recettes encaissées SMT (KX) : 7 000. Dépenses sur charges JX : 2 000. Excédent KZ : 5 000. Hausse des dettes d'exploitation de 1 000 en N par rapport à N−1, impact VC de −1 000. VA, VB et JG nuls dans le jeu; KZC : 4 000.
- Le don de 4 000 a effectivement rejoint le compte au cours de N dans la fiction. Rapprocher la remise avec le don et compter le flux une seule fois. La dotation d’ouverture de 10 000 reste hors recettes d’activité. Ventilation KA/KB et imputation réelle du don à viser. Le cas limite de paiement avant arrêté diminue à la fois la trésorerie et la variation des dettes; le résultat de travail reste 4 000.
- Recalcul intégral, classifications des 118 couples, réserves professionnelles, écart bancaire fictif de 500 FCFA et suspension des clôtures préservés. #151, #152, #153 et DS003-A restent ouverts.

## Points d’arrêt et interventions

La préparation des dossiers reste possible sur les pièces déjà qualifiées. Pour passer à l’ouverture ou à la recette, il manque les réponses et preuves externes (récépissé, IFU et conditions des prestataires), les pièces de reconstitution/visas, les contrôles protection des données et le candidat attesté. Les chiffrages complets nécessitent des références de prix de même portée et la preuve des fonds. Aucun acte déjà suffisant ne doit être recréé. Les dossiers de programme et les montants réels restent dans l’espace privé.
