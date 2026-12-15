# Transmission Work — lot 016

Revue statique ciblée : liste des fichiers et deux différences représentatives (source et tests lorsqu’ils existent) pour chacune des 27 PR #175–201. Les suites techniques restent des preuves distinctes de la recette métier. Référentiel privé : 237 critères, rattachements ci-dessous par famille.

| PR | Changement et preuve inspectée | Famille et reste fonctionnel |
|---|---|---|
| #175 | Passerelle, calcul des soldes, test émulateur des neuf voies et du rejeu | F11-01 : contrôler les neuf voies à l’écran |
| #176 | Évaluation des mandats, rôles et pièces; tests de révision et signataire double | G11-01/F11-01 : valider politiques et pièces de pouvoir |
| #177 | Consolidation Club/Finance; test isolation de session candidat | S11-01 : recette à deux identités |
| #178 | Ancien statut et test de message neutre | G11-02 : reprise fidèle et traitement humain |
| #179 | Intégration du delta #178 | G11-02 : vérifier SHA de recette |
| #180 | Reprise d’une création et reçu rapproché côté registre | F11-01 : prouver reprise après coupure et sans doublon |
| #181 | Limite de volume et test sans écriture partielle | F11-01 : message, écart et remise en traitement |
| #182 | Lecture des actes et pièces vérifiées à même révision | G11-01 : preuve originale et mandat applicable |
| #183 | Reçu Nour et clé d’inscription associée | N11-01 : reprise assistée sans doublon |
| #184 | Regroupement de #182 et #183; tests de fermeture et limites repris | G11-01/N11-01 : qualifier parcours intégrés |
| #185 | Passerelle et lecture des actes; test d’exigence de pièce et de rejeu | F11-01 : avis, preuves et résultats observés en recette |
| #186 | Lecture invitation/événement cohérente; test émulateur export | C11-01 : refus après retrait et restitution de l’audience |
| #187 | Reconstruction par révision; test d’isolement des écarts | F11-01 : rapprochement exhaustif et restitution |
| #188 | PV versionné, preuve de procuration et tests des deux signataires | G11-01 : séquence convoquer, voter, signer et archiver |
| #189 | Allégement des décomptes lors de la reconstruction | F11-01 : parité avec registre et contrôle des écarts |
| #190 | Consolidation #186/#188/#189; preuves reprises, dont test Agenda | G11-01/C11-01/F11-01 : recette sur version attestée |
| #191 | PV relié aux originaux contrôlés; test de conservation des mandats | G11-01 : dépôt, accès indépendant et chaîne de preuve |
| #192 | Dossier d’approbation lié à commande et version; test de liaison écran | F11-01 : distinguer décision, signatures et droit de mutation |
| #193 | Agrégats monétaires incrémentaux et assertions de projection | F11-01 : parité journaux, balance et états à révision identique |
| #194 | Suivi de la décision séparé du PV signé | G11-01 : état d’exécution distinct du PV et de l’adoption |
| #195 | Rejet des lectures de présences obsolètes; test retour à l’activité | G11-02 : changement de périmètre avec requêtes tardives |
| #196 | Mode recette isolé dès l’écriture; contrôle de la passerelle | T11-01 : séparation effective et indication du mode |
| #197 | Regroupement #193 à #196; quatre CI réussies au SHA e0454569bc5105704ab8a35ba4137df31fbcbc71 | Candidat technique; déploiement et recette métier non attestés dans ce lot |
| #198 | Vérification du contenu des originaux et test sur émulateur | G11-01 : prouver provenance, intégrité et indépendance du contrôle |
| #199 | Date serveur lors de la vérification des pouvoirs | G11-01 : expiration et révocation avant action |
| #200 | Conservation de la saisie suivante après confirmation et test de reprise/rechargement | G11-02 : préserver la donnée et distinguer les deux états |
| #201 | Consolidation #199/#200 sur #197; deltas gouvernance et présences | Identifier le SHA effectivement servi avant les essais; intégration de #198 à vérifier séparément |

CI #197 : [Android](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/46626560367), [Agenda/Nour](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/46626560390), [Cloudflare preview](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/46626560374), [Firestore](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/46626560445).

## Écrans et transitions à spécifier dans Codex

| Circuit | Acteurs, champs et états | Condition de transition et motif de refus |
|---|---|---|
| Mandat, délégation et récusation | Secrétariat prépare acte, autorité, personne, fonction, dates, périmètre, exclusions et preuve. Autorité compétente instruit; administrateur applique. Brouillon → instruit → actif → expiré/révoqué. La récusation est liée à un dossier. | Contrôler date serveur et version au moment de l’acte, statut et compétence. Refuser mandat absent, expiré, révoqué, hors périmètre ou acteur récusé. Donner le motif autorisé sans révéler une pièce privée. |
| Dépôt et contrôle indépendant | Déposant soumet pièce, catégorie, classification, source, version et référence. Vérificateur habilité contrôle provenance, contenu et version. Déposé → en contrôle → qualifié ou à corriger. | Requérir la séparation des acteurs lorsqu’elle est applicable; conserver preuve de contrôle, date et révision. Écarter une copie différente ou non accessible. Une version de remplacement ouvre une nouvelle qualification. |
| GED | Secrétariat classe série, dossier, confidentialité, durée ou règle de conservation, original et versions. Consultation et émission par rôle autorisé. | Aucun accès déduit d’un simple lien. Conserver original et version émise, restreindre preuves et motifs; refuser diffusion hors périmètre et version sans visa. |
| Séance | Autorité compétente convoque; SG renseigne organe, ordre du jour, participants, procurations, quorum, vote et pièces. Préparée → convoquée → tenue ou reportée → délibérations consignées. | Appliquer la règle de l’organe et de la convocation selon les textes. Refuser votes non habilités, procurations non prouvées, quorum insuffisant ou point hors ordre du jour selon le cas. |
| PV et décision | SG prépare la version du PV; Président et SG signent la version exacte. Organe compétent décide. Le responsable désigné reçoit l’action et ses limites. | Un PV signé démontre la signature. La qualification, l’adoption et l’autorisation d’exécution gardent des preuves distinctes. Une pièce remplacée après signature appelle une nouvelle instruction; version précédente conservée. |
| Notification et suivi | Secrétariat notifie la décision dûment autorisée; exécutant renseigne échéance, avancement et pièce; contrôleur habilité constate. | Identifiant, audience, date, référence de décision, résultat. Afficher en attente quand l’autorisation manque; notification minimale et suivi distinct de l’archive signée. |

## Compléments de recette sur données fictives

| Cas et famille | Action | Acceptation |
|---|---|---|
| W016-01 · G11-01 | Révoquer le pouvoir entre préparation et action | Acte refusé; historique et motif conservés |
| W016-02 · G11-01 | Remplacer une pièce après signature | Aucune réutilisation des visas; original signé conservé |
| W016-03 · G11-01 | Vérifier une pièce par un autre profil | Preuve de provenance, empreinte, version et contrôleur; copie différente refusée |
| W016-04 · G11-01 | Consulter un PV signé sans preuve d’autorisation d’exécution | PV lisible au rôle autorisé et décision non exécutable |
| W016-05 · F11-01 | Relire approbation de N après changement vers N+1 | État en instruction; aucun acte sur un visa devenu obsolète |
| W016-06 · F11-01 | Comparer registre et agrégat divergent à même révision | Écart visible par nature; suspendre l’usage de l’agrégat comme preuve et garder deux références |
| W016-07 · G11-02 | Saisir une nouvelle présence pendant une confirmation tardive | Dernière saisie préservée et confirmation distinguée d’un rechargement raté |
| W016-08 · S11-01 / G11-02 | Changer de session avec accès retiré | Aucune donnée, sélection ou impression de la session précédente; refus documenté |

Finance : comparer une révision stable de l’agrégat avec journal, grand livre, balance et rapprochement par exercice, compte et pièce. Comparer montants bruts, recettes, charges, transferts, contributions en nature et annulations selon leur impact; revoir les états sans assimiler un indicateur à une édition réglementaire. Rendre explicites référence, valeur calculée, valeur observée, différence, motif et pièces. La reconstruction préserve historique et preuve de la révision. Le 552 garde un rapprochement distinct, et sa présentation SMT reste à faire viser.

Aucun de ces huit essais n’a été exécuté en staging par Work. #151, #152, #153 et DS003-A restent ouverts. Clôture suspendue. Le document interne local ff09942 n’est pas une source utilisée dans cette revue et demeure confidentiel.
