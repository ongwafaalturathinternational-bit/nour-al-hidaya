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

## Point unique de reprise Work 029

Dès rétablissement de l’accès Codex, ouvrir ce document et [l’ordre en six livraisons](REPRISE-CODEX-WORK-027.md). Commencer par identifier le SHA, l’ascendance des contributions #211 à #214, le lien et les empreintes des artefacts, l’environnement isolé et les profils autorisés. Aucun signalement postérieur à #214 au relevé. Conserver les résultats des recettes antérieures dans leur propre environnement et révision.

| État | Travail restant ou preuve |
| --- | --- |
| Documentaire achevé pour instruction | Prérequis des six livraisons, cas FIN-01–16, jeux F27/F28, critères de parcours complet. Cartographie des 118 couples préservée. Plans, modèles et chiffrage partiel 2027 conservés dans l’espace privé. |
| Indépendant réalisable | Préparer spécifications de transport par charge, route et durée; quantifier stocks apportés et capacités des sites; compléter les comptes rendus sur pièces déjà présentes; traiter les prix uniquement quand une référence de portée comparable arrive. Éviter les nouveaux dossiers qui doublent les modèles. |
| Dépend d’un justificatif | Réponses administratives, pièces de financement et de reconstitution, capacités de l’opérateur et devis rendus site; réutiliser les pièces déjà qualifiées. |
| Dépend d’une décision | Choix du programme, volumes, achats et conditions de lancement, périmètre de flux de données et de publication. L’adoption et le déploiement restent réservés. |
| Dépend d’un avis professionnel | Régime et ouverture Finance, traitement des réserves, valorisation, flux de données et contrôle sanitaire applicable aux programmes concernés. |
| Dépend de Codex / recette | L1 atteste l’environnement et les identités. L2 vérifie droits et actes. L3/L4 qualifient inscriptions et stocks. L5 prouve le registre et les exports de travail. L6 exécute le parcours complet F28 et rassemble les preuves au même SHA. |

### Contrôle de concordance F27/F28

Comparaison effectuée entre les deux fixtures, la transmission et le classeur de contrôle. Les sept attendus F27 correspondent aux sept relectures F28. Les huit cas limites ont une preuve concordante dans le classeur : lettrage excédentaire refusé, amortissement final 3 333 sur 10 001, reliquat épuisé à zéro, valorisation indicative de 2 250 pour 90 minutes, aucune comparaison entre deux révisions, divergence de rejeu sans mouvement (stock 13), paiement avant arrêté (SN/SMT 4 000), et variation de dettes nulle (SMT 5 000). F28 couvre dix domaines, huit remises et six refus/rejeux. Aucun écart numérique relevé et aucune preuve nouvelle sur le produit.

Le modèle SMT demeure celui du JO OHADA p. 435 (compte de résultat) et p. 436 (note 3). KX 7 000 − JX 2 000 donne KZ 5 000; l’impact de la hausse des dettes est −1 000, d’où KZC 4 000 comme en SN p. 347. Le don reste soumis au visa pour KA/KB. Le recalcul intégral, les classifications de 118 couples, les réserves et l’écart fictif de 500 en instruction sont maintenus; clôtures suspendues. #151, #152, #153 et DS003-A restent ouverts.

## Complément opérationnel Work 030

Les six livraisons et preuves du [point unique Work 029](#point-unique-de-reprise-work-029) restent applicables. Les dossiers et chiffres réels de préparation restent privés. Ce lot précise les contrats fonctionnels d’instruction; aucune action réelle ou recette du produit n’a été effectuée.

| Livraisons | Exigence supplémentaire reliée aux preuves existantes |
| --- | --- |
| L2/L3 · Programme, pièces et missions | Une capacité candidate n’active pas une autorisation. Relier programme, phase, version, site, rôle, mission datée, remplaçant, formation et présence. Interdire l’autovalidation des conflits et la collecte de données non autorisée. |
| L3/L4 · Dédoublonnage et stock | Contrôler un droit par ménage/campagne et la réservation de lot. Tracer idempotence, concurrence, réseau et preuve de remise. Une confirmation provisoire hors connexion ne vaut pas droit confirmé; rapprocher avant toute remise concurrente. Séparer réception, garde et inventaire indépendant. |
| L4/L5 · Devis et commande | Normaliser unité, conditionnement, quantité, taxes, livraison, frais, prix rendu, validité et exigences. Conserver l’offre et sa révision. Distinguer estimation indicative, devis, décision et engagement. Rapprocher commande, réception indépendante et facture avant paiement, selon mandat en vigueur. |
| L5/L6 · Déclenchement et rapport | Calculer le plafond à partir du minimum entre objectif approuvé, stock conforme, capacité logistique et financement justifié après coûts fixes. Un montant manquant est inconnu. Un coût variable nul peut être utilisé seulement s’il est justifié; les coûts fixes doivent rester couverts. Affectation sur preuve, réduction/extension tracée, aucun engagement automatique. |

Le prix indicatif peut soutenir l’instruction d’un scénario. Les offres et disponibilités réelles, les pouvoirs et pièces externes et la preuve du candidat restent nécessaires pour les actions concernées. Dernière PR Codex relevée : #214. FIN-01 à FIN-16, F27/F28, qualifications des 118 couples, recalcul intégral, réserves, écart fictif de 500 en instruction et clôtures suspendues préservés. #151, #152, #153 et DS003-A ouverts.

## Point d’arrêt institutionnel Work 031

Conserver le [point unique de reprise Work 029](#point-unique-de-reprise-work-029), le complément 030 et les [six livraisons](REPRISE-CODEX-WORK-027.md). Dernière PR relevée : #214. Le classeur privé contient l’index des versions et neuf validations regroupées. Les pièces existantes restent dans l’espace privé.

| État | Reprise et preuve requise |
| --- | --- |
| Documentaire achevé | Modèles et procédures candidats, index 56 références, calendrier et dossier 2027, critères, fiche de préparation terrain et fiche de recette utilisateur. La préparation reste séparée d’une adoption ou d’une disponibilité produit. |
| Indépendant utile | Actualiser uniquement à réception d’un prix comparable, d’une mesure, d’une preuve existante ou de données validées. Préserver les 33 lignes indicatives et les 48 postes à chiffrer. |
| En attente de pièces, décision ou visa | Récépissé et IFU à leur délivrance, preuves des opérations documentées et des constats actuels, prix comparables et fonds prouvés, paramètres terrain, visa comptable et flux de données qualifiés. Voir V03 et V04 dans le tableau privé actualisé. Ne pas redemander les pièces déjà qualifiées. |
| Dépend de Codex | Prouver SHA, ascendance, artefacts et environnement isolé. Puis qualifier les six livraisons. |
| Dépend de la recette Web et Android | Onze parcours préparés : T11-01, S11-01, C11-01, G11-01, G11-02, N11-01, O11-01, B11-01, F11-01, P12-01 et P12-02. Aucun essai utilisateur exécuté au lot 031. Utiliser les preuves déjà reliées aux 237 critères et les fiches Work 011/012. |

Fiche Ramadan : limiter la capacité au minimum entre objectif, denrées admissibles, conditionnement et équipements, transport, stockage, équipe/postes et fonds confirmés après coûts fixes. Les prérequis et la preuve globale conditionnent l’affichage. Sept cas de classeur fictifs recalculés, sans effet produit. Aucun lancement automatique.

FIN-01 à FIN-16, 118 qualifications, F27/F28 et preuves antérieures conservés. Recalcul intégral, réserves, écart banque fictif de 500 FCFA toujours en instruction et clôtures suspendues. #151, #152, #153 et DS003-A restent ouverts.

## Complément opérationnel Work 032

Ces critères précisent les onze parcours existants et les six livraisons. Les notes de lecture utilisent le code local en lecture seule. La recette des critères ci-dessous reste à exécuter sur un candidat attesté, en Web et sur Android.

| Référence de recette | Comportement attendu | Preuve à recueillir |
| --- | --- | --- |
| N11-01, Nour Al-Hidaya | Un agent autorisé inscrit une personne sans courriel ni appareil personnel et réutilise sa référence pour le niveau, l’affectation et le suivi. Le formateur ne voit que ses groupes. Le candidat à l’attestation reste en brouillon jusqu’aux contrôles de validation définis. | Enregistrement fictif sans courriel, affectation, présentation dans la session autorisée et refus hors groupe. Une attestation brouillon est vérifiée séparément de la décision d’émission. |
| G11-02, Club Khuddam (sous-parcours G11-02a) | La catégorie de volontariat ne confère aucun accès à elle seule. Les étapes candidature, affectation à une mission, préparation, présence et bilan sont distinctes. Une affectation ou un accès retiré cesse d’autoriser les actions concernées. | Candidature, mission, trace de formation, présence ou refus, périmètre par rôle et vérification après changement de session. |
| O11-01, opérations et continuité | En faible connectivité, conserver le brouillon autorisé avec sa référence. Une action reste en attente de confirmation. Après retour du réseau, réconcilier une seule fois et signaler les divergences. En assistance sociale, réutiliser la référence minimale du dossier et réserver les informations sensibles au périmètre qualifié. | État avant interruption, rapprochement après rejeu, journal de l’exception et contrôle de l’absence d’exposition hors périmètre. Les évaluations des dossiers sanitaires demeurent réservées aux intervenants qualifiés. |
| C11-01/C11-01a, accès public et trilingue ; S11-01, confidentialité de session ; N11-01, reprise | Contrôler la distinction entre entrée publique et espace authentifié, les libellés FR/EN/AR, la direction RTL, l’ordre de focus et la lisibilité sur téléphone. Annoncer clairement l’état de synchronisation ou de refus, dans la langue choisie. | Captures par langue et format, contrôle du clavier et du focus sur Web, navigation Android et comparaison des transitions. |

Rectificatif Work 038 du tableau 032. La ligne Club portait C11-01 et la ligne ergonomie portait P12-01/P12-02. Les définitions originales 011–012 attribuent ces derniers au registre de recette et à la restauration. Aucun identifiant renuméroté. Voir la [concordance des onze parcours](REPRISE-ET-RECETTE-WORK-037.md#concordance-des-onze-identifiants).

Cinq exercices documentaires fictifs C32-01 à C32-05 ont couvert l’indisponibilité du portail, la connexion interrompue, la perte d’appareil, l’incident de sécurité et la restauration avec contrôle d’un doublon. Les preuves produit restent à recueillir. Les modalités pédagogiques et opérationnelles candidates sont soumises à l’instruction des responsables compétents.

## Complément stratégique Work 033

Reprendre les exigences ci-dessous dans [les six livraisons existantes](REPRISE-CODEX-WORK-027.md). Les rôles source, le jeu fictif et la qualification de l’environnement relèvent de la livraison 1. Les identifiants et référentiels communs du lot 021 servent de référence fonctionnelle.

| Exigence de recette | Critères et livraisons | Comportement attendu et preuve |
| --- | --- | --- |
| S33-01, pilotage de la Présidence | ADM-08, ADM-09, ADM-11. Livraisons 2 et 6. | Afficher à un arrêté donné décisions, échéances, risques, contrôles et rapports à partir des sources autorisées. Distinguer adoption, autorisation et exécution. Un lien ouvre la source autorisée, où s’effectuent corrections et validations. Preuve par comparaison avec les actes et leurs révisions pour deux rôles fictifs. Réutiliser l’accès institutionnel et le suivi apportés par #211. |
| S33-02, mesure des programmes | MET-01, MET-02, INT-01. Livraisons 3, 4 et 6. | Compter une personne canonique une fois par période et périmètre pour chaque indicateur qui exige des personnes distinctes. Recalculer les unions, séparer personnes et ménages, signaler les identités en revue. Deux activités de programmes différents et une participation ultérieure de la même personne conservent leur historique. Une identité suspecte reste en revue sans fusion automatique. Réutiliser les confirmations et contrôles d’accès existants. |
| S33-03, suivi Nour | MET-01, MET-02, INT-01, N11-01. Livraisons 3 et 6. | L’agent inscrit la personne sans courriel ni smartphone. Le formateur habilité réutilise la référence pour séance, exercice, présence, évaluation et rapport. L’évaluation comparée conserve la grille et sa version. L’activité à distance, la présence confirmée et le brouillon d’attestation sont distincts. Tester un formateur hors groupe. Partir du service interne #212. |
| S33-04, périmètre territorial | ADM-03, ADM-04, SEC-01, MET-01 à MET-04. Livraisons 2, 3 et 6. | Une affectation active borne le détail et l’export par mission, localité et dates. Aucun droit nouveau sur la seule base d’une catégorie volontaire. À l’expiration ou révocation, un lien de détail et une demande d’export sont refusés. Les centres et équipes réutilisent les référentiels centraux autorisés. |
| S33-05, qualification des agrégats | ADM-09, FIN-03, FIN-04, FIN-05 et FIN-08. Livraisons 4, 5 et 6. | Afficher l’arrêté, la source, la révision, le périmètre, l’unité et la couverture. Les états zéro vérifié, inconnu, non applicable et accès refusé sont distincts à l’écran et dans l’export autorisé. Ventiler engagements, réceptions et dons en nature. Les preuves #213 et #214 restent à leurs périmètres techniques. Recalcul intégral maintenu. |

Les preuves attendues complètent notamment N11-01, G11-01, O11-01 et F11-01. Les quatre contrôles documentaires M33-01 à M33-04 ont vérifié le décompte unique, la division et ses limites, les quatre états d’affichage et une règle de périmètre sur des données fictives. Recette des modules, revues FR/EN/AR et preuves de sécurité sur candidat attesté à effectuer. Les chiffres provisoires de la maquette privée sont fictifs.

## Complément programmes Work 034

Rattacher ces compléments aux [six livraisons](REPRISE-CODEX-WORK-027.md). Réutiliser les sept familles de données communes du lot 021 et le dictionnaire existant. Les personnes, mandats, pièces, décisions, programmes, opérations financières, stocks et reçus restent saisis dans leur module source. Le tableau de bord reprend leurs agrégats autorisés, à même périmètre et arrêté.

| Exigence | Critères, parcours et livraison | Comportement attendu et preuve à recueillir |
| --- | --- | --- |
| S34-01 Formation assistée | MET-01, MET-02, INT-01. N11-01 et O11-01. Livraisons 1, 3 et 6. | Depuis une personne autorisée ou en revue, enregistrer une candidature sans compte personnel et réutiliser la référence pour critères, affectation, présence et évaluation versionnée. Reprendre #212 où applicable. Les rapports présentent des agrégats sans exposer le dossier enfant. Vérifier sur deux rôles et deux modalités. |
| S34-02 Aides scolaires | MET-01, MET-02, FIN-05, INT-01. O11-01 et P12-02. Livraisons 2, 3, 4 et 6. | Versionner les critères. Exiger une revue indépendante avant confirmation. Contrôler doublons sur personne canonique, période et type d’aide. Vérifier la compatibilité entre types, l’absence de fusion sur homonymie, le rejeu et la remise traçable sans divulgation. Le renouvellement reste une décision distincte. |
| S34-03 Orientation administrative | MET-02, ADM-03, SEC-01. O11-01 et G11-01. Livraisons 2, 3 et 6. | Limiter le dossier à référence, statut, destinataire et suivi autorisés. Une orientation urgente emprunte le circuit local approuvé même si le formulaire est incomplet. Aucune exigence de donnée clinique dans WAT Connect. Vérifier périmètre, export et absence de détail hors rôle. |
| S34-04 Équipements et maintenance | MET-01, FIN-05, ADM-03. O11-01. Livraisons 3, 4, 5 et 6. | Relier enquête, réception, affectation et maintenance à la référence unique du site et de l’actif. Laisser le dimensionnement en étude si mesure ou visa manque. Vérifier réception et deux maintenances sans recréer l’actif. Réutiliser les preuves de stock où elles s’appliquent. |
| S34-05 Rapports et capacités | ADM-09, MET-01, FIN-08, INT-01. O11-01 et F11-01. Livraisons 3 à 6. | Afficher capacité et couverture à partir des preuves par programme et localité. Distinguer zéro vérifié, inconnu, non applicable et refus. Réutiliser M01 à M14 avec déduplication. Ajouter en candidats le délai médian de retour administratif et le taux de maintenances dues effectuées à temps. Exiger source, date, révision, période et couverture au rapport. |

E34-01 à E34-04 sont des contrôles documentaires sur données fictives. La recette de ces comportements reste à exécuter sur un candidat attesté. Les preuves de #211 à #214 restent à leur niveau actuel.

## Complément fonctionnement et lancement Work 035

Ces critères complètent les onze parcours et [les six livraisons](REPRISE-CODEX-WORK-027.md). Réutiliser les familles de données du lot 021. La preuve source reste dans son module. Les dossiers protégés, les données cliniques et les secrets ne circulent pas par les liaisons de pilotage.

| Exigence | Références | Attendu et preuve de recette |
| --- | --- | --- |
| S35-01, demande, décision et remplacement | ADM-01, ADM-04, ADM-08 et ADM-11. G11-01 et P12-02. Livraisons 2, 3 et 6. | Suivre le dossier et les tâches par référence, responsable, état et échéance. Le remplaçant exécute uniquement dans un mandat actif et ne contrôle pas sa propre action. L’autorisation et l’exécution demeurent distinctes. Réutiliser le suivi de #211. |
| S35-02, articulation avec les services externes | ADM-05, ADM-06, ADM-07, ADM-10 et INT-02. C11-01 et G11-01. Livraisons 1, 2 et 6. | Tester en environnement attesté les seules liaisons approuvées. Exports unitaires ou flux limités à la référence et aux champs permis. Les rappels et les réunions ne créent pas de décision. Vérifier le repli sans service externe. |
| S35-03, cycle d’accès et passation | ADM-03, ADM-04 et SEC-01. T11-01, S11-01, G11-02 et N11-01. Livraisons 1 à 3. | Distinguer accès personnel, rôle délégué, identité technique et dossier bénéficiaire. Tracer création, transfert et retrait, avec vérification de la session et du périmètre. Un ancien lien doit être refusé après révocation. Préserver l’inscription assistée de #212 sans courriel ni smartphone. |
| S35-04, protection et réclamations | MET-02, ADM-03, ADM-10 et SEC-01. O11-01 et P12-01/02. Livraisons 2, 3 et 6. | Enregistrer une référence minimale depuis une voie assistée ou sans appareil. Restreindre l’accès et prévoir une voie de repli en cas de conflit. L’autorisation de diffusion d’une image reste distincte de la fourniture de l’aide. Tester alertes minimales et refus de l’export général. |
| S35-05, bilan versionné | ADM-09, MET-01, FIN-03, FIN-05 et FIN-08. O11-01, B11-01, F11-01 et P12-02. Livraisons 3 à 6. | Produire à même arrêté, avec origine et version, les chiffres dédupliqués et états de qualification M01–M14. Une correction ouvre une nouvelle révision avec historique. Contrôler les destinataires et le statut de diffusion. Utiliser #213 et #214 dans leurs périmètres qualifiés. |
| S35-06, jalons et repli du pilote | SEC-02 et INT-01. T11-01, S11-01, N11-01 et O11-01. Livraison 1 et passage des livraisons 2 à 6. | Vérifier SHA, routes, versions Web et Android, comptes fictifs, reprise et conditions de suspension avant ouverture. Consigner preuve et responsable, puis répéter les parcours affectés sur un candidat attesté après correction. |

M35-01 à M35-06 ont vérifié sur modèle documentaire la transmission, l’autorisation avant exécution, le remplacement borné, la confidentialité des remontées, le rapprochement intermodule et le versionnement des rapports. Aucun essai sur le produit. Les fonctions et les connecteurs restent soumis aux autorisations et preuves applicables.

## Complément pérennité et exploitation Work 036

Réutiliser les onze parcours, les sept familles de données communes et [les six livraisons](REPRISE-CODEX-WORK-027.md). Les hypothèses et barèmes de simulation restent dans le dossier privé. #211 à #214 conservent leurs périmètres attestés. Les critères qui suivent demandent des preuves sur un candidat isolé.

| Exigence | Références | Attendu et preuve de recette |
| --- | --- | --- |
| S36-01. Coûts et capacité | SEC-02, ADM-09, FIN-08, INT-02. T11-01, O11-01 et P12-01. Livraisons 1, 3 à 6. | Observer lectures, écritures, index, stockage et flux distincts à la journée et au mois. Ventiler gratuité, abonnements, excédents et postes inconnus. Les alertes n’arrêtent pas à elles seules les dépenses. Tester un garde-fou approuvé sur flux non essentiel sans atteinte à l’intégrité. |
| S36-02. GED, empreinte et réversibilité | ADM-02, ADM-03, FIN-02, INT-01. G11-01, F11-01 et P12-02. Livraisons 2, 4, 5 et 6. | Lier une référence d’objet à son opération, sa version et son empreinte. Vérifier preuve originale, remplacement versionné, refus hors rôle et restauration indépendante. Évaluer la localisation et les conditions d’un export avant de retenir un stockage. |
| S36-03. Charge isolée | SEC-02, INT-01, MET-01 et MET-02. T11-01, N11-01 et O11-01. Livraisons 1, 3 et 4. | Préparer des charges fictives graduées, tester pagination, reprise réseau, pièces et pointes. Consigner p95, erreurs, volumes et absence de confirmation en double. Exclure toute charge de la production. Réutiliser les contrôles de rôle et de rejeu qualifiés. |
| S36-04. Notifications | ADM-05, ADM-06, ADM-03 et SEC-01. G11-01, G11-02, N11-01, O11-01 et F11-01. Livraisons 2 à 6. | Séparer reçu, rappel, alerte obligatoire pour une fonction et confidentialité. Dédupliquer par événement, version, destinataire et canal. Respecter préférences, langue et horaires. Réévaluer rôle et validité avant envoi/rejeu. Préserver un accès assisté et refuser les détails sensibles hors portail. |
| S36-05. Assistance | SEC-01 et INT-01. T11-01, S11-01, N11-01 et O11-01. Livraisons 1 à 4. | Reprendre la fiche d’assistance 035 avec version, SHA, gravité, propriétaire et preuve neutralisée. Vérifier récupération, droit refusé et état de synchronisation avant ressaisie. La correction métier reste au module propriétaire. |
| S36-06. Démonstration | SEC-02, ADM-09, MET-01 et MET-04. T11-01, C11-01, S11-01, G11-01, G11-02, N11-01, O11-01, F11-01 et P12-01. Livraisons 1 à 6. | Qualifier candidat, route Web/APK, jeu fictif et accès hors production. Refuser un projet inconnu. Montrer une fonction seulement avec une preuve qualifiée, sinon présenter une fiche de scénario candidat. Finance en état de travail uniquement. |
| S36-07. Sauvegarde et repli | SEC-02, INT-01, ADM-02 et FIN-02. P12-02, T11-01 et F11-01. Livraisons 1, 2, 5 et 6. | Consigner intervalle de copie, point et durée de reprise, manifeste et droits. Restaurer sur cible isolée, rapprocher volumes et totaux, refuser les altérations. Vérifier séparément le repli de code, l’intégrité des données et la reprise des droits. |

D36-01 à D36-04 ont été exécutés hors produit sur preuves fictives. Les quatre scénarios de charge sont préparés. Leur exécution, la recette Web et Android et la mesure des objectifs de récupération restent à effectuer sur un candidat attesté.
