# Dossier interne Ramadan et Tabaski

Utiliser uniquement les données fictives autorisées sur staging. Aucun achat, décaissement ou mouvement de stock réel. Les références bénéficiaires restent sur le poste.

1. Dans Projets, ouvrir la campagne puis Préparer une distribution. Reporter les quantités réceptionnées, sorties et réintégrées du même lot. Dans Rapprocher le stock et les retours, indiquer le comptage physique et chaque original de retour avec le nombre indiqué sur la pièce.
2. Exporter le bordereau WAT-stock et conserver ce fichier intact. Préparer le constat, ajouter la date et, en présence d’un écart, la mesure corrective. Le gestionnaire habilité enregistre le jalon du projet.
3. Pour une seule dépense validée correspondant au lot, utiliser la pièce originale dont l’empreinte a été enregistrée en Finance sur ce projet. Préparer séparément le bon de réception.
4. Compléter [le CSV](distributions.csv) en UTF-8. Saisir une ligne par distribution, par exemple `D01;B01;4;1`. Le premier code doit être unique. Réutiliser le deuxième pour le même bénéficiaire dans ce dossier. Utiliser uniquement lettres sans accents, chiffres, tirets ou tirets bas. Les sorties sont positives, les retours vont de zéro aux sorties. Sans nom, courriel ni téléphone.
5. Dans Rapprocher le dossier de campagne, sélectionner le bordereau, le justificatif financier, le bon, sa quantité, le CSV et les originaux des retours. Comparer. Un écart de réception signifie quantité du bon moins quantité enregistrée. Les écarts de sorties et retours correspondent au CSV moins le bordereau. Le dernier nombre est celui des originaux absents.
6. Conserver le rapprochement exporté sous accès financier restreint. Le gestionnaire peut reporter la synthèse au projet après examen. Toute nouvelle mesure du même dossier doit être datée sans écraser la précédente. Sur le tableau de bord, actualiser le portefeuille puis consulter les constats de la campagne.

La concordance des quantités et empreintes ne prouve ni la remise individuelle ni l’authenticité des documents. La Présidence voit le dernier constat par bordereau, toutes périodes confondues. Un nouveau bordereau constitue un nouveau dossier. Ne pas additionner les références bénéficiaires entre dossiers.

## Réemploi des pièces depuis la V86

Dans le même panneau, sélectionner les derniers exports DOSSIER de chaque dossier à rapprocher. « Comparer les dossiers enregistrés » contrôle les empreintes contre les jalons et signale les pièces communes, même utilisées sous deux rubriques différentes. Un export sélectionné deux fois ne forme pas deux dossiers. Écarter les anciennes versions et les fichiers modifiés. Le contrôle accepte jusqu’à 40 fichiers de 64 Kio chacun.

Pour examiner un dossier en préparation, sélectionner aussi les exports antérieurs dans le formulaire de comparaison des documents. Le constat signale les écarts à examiner. Les autres dépenses validées sont recherchées avec le mandat financier. L’écart de compte concerne le compte entier. Au-delà de 200 lignes par lecture, le contrôle concerné est indisponible. L’absence d’alerte ne couvre ni les dossiers non sélectionnés ni les originaux numérisés différemment.

## Contrôle par activité depuis la V88

Dans la fiche projet, choisir « Comparer présences et distributions » avec les droits projets, activités et présences. Choisir une activité réalisée et son seul CSV. Les deux registres doivent utiliser les mêmes références anonymes. Les doublons de présence concordants sont comptés une seule fois. Les pointages contradictoires sont comptés séparément. Un écart appelle une vérification du registre, sans modification automatique. Cette comparaison ne demande aucun accès aux finances ou aux affectations du Club.

### Cas distinct des dons en nature · V101

Pour un don courant destiné à la distribution, consulter Finance → Comptabilité de travail sur le même exercice. Comparer le projet et la référence du justificatif avec la convention et le bon de réception. Vérifier la valorisation avant de cocher la ligne. Si le don est déjà compris dans un autre dossier, suspendre l’imputation et soumettre l’écart au contrôle indépendant. Ne pas créer une dépense pour rattacher un don à un achat. La valeur projetée ne vaut ni reçu de stock ni preuve de remise. Les quantités distribuées et retournées restent à rapprocher avec les bordereaux du lot.

### Prévol local de C8-TX-01

Exécuter node prevol.mjs dossier.json sur copie privée. Scénario C8-TX-01, fictif vrai, production faux, coutFCFA et montantReel nuls. Les champs operateur, valideur, temoin contiennent trois codes fictifs R-000 distincts. L’objet preuves contient les SHA-256 hexadécimaux minuscules des pièces isolement, gratuité, mandat, paquet et pvPurgeFictive. L’objet retentionHeures précise application, hebergeur, ci et sauvegardes, en heures entières depuis la création du journal, zéro si aucune collecte.

Le témoin confronte les empreintes aux originaux, confirme indépendance et gratuité et examine les paramètres effectifs de l’hôte isolé et de toutes les copies. Sur trace factice horodatée, constater la disparition et l’impossibilité de restauration au plus tard à 168 h. Refuser toute destination inconnue ou non maîtrisée. Le contrôle de forme ne prouve aucune suppression et ne lance aucun essai. Conserver le constat anonymisé selon la décision de Gouvernance.

### Pièces du témoin et contrôle de cohérence

Exécuter localement `node constat.mjs /chemin/vers/dossier-prive`. Aucun envoi. Fournir dossier.json conforme au prévol et les cinq pièces nommées exactement comme les clés de preuves, sans extension. Les empreintes portent sur les octets originaux. Ne pas joindre de journaux bruts ou de données réelles. Le [jeu fictif](constat.test.mjs) montre le format et ne vaut pas constat.

1. Le témoin examine hors application l’identité de l’environnement, le stockage dédié, le blocage des sorties, l’absence de secrets ou de liaisons de production et la gratuité. Il rattache son relevé JSON isolement au paquet par empreinte.
2. Le témoin choisit un marqueur aléatoire sans donnée personnelle. Seule son empreinte SHA-256 figure dans trace. Pour chaque canal, relever avant et après le nombre de correspondances, la possibilité de restauration et les instants UTC au format ISO avec millisecondes. Si la collecte est désactivée, justifier le réglage et les deux absences. Une recherche impossible ou un accès refusé ne vaut jamais zéro.
3. Les relevés anonymisés portent les noms application, hebergeur, ci, sauvegardes. Leur empreinte est inscrite dans observations du document pvPurgeFictive. Vérifier le délai depuis la création commune, y compris pour les copies. Ne pas effacer des journaux tiers pour obtenir une preuve.
4. Le témoin confronte les relevés aux traces autorisées, consigne les écarts et signe le PV sur support réservé. Le programme vérifie les correspondances et les délais déclarés. Il ne constate pas lui-même l’état des plateformes et ne délivre aucune autorisation.

### Mesure limitée au stockage SQLite local

[Relevé anonymisé](mesure-locale.json) et [outil reproductible](purge-locale.py). Comparer l’empreinte SHA-256 du fichier Python à celle du relevé. L’outil utilise une base neuve privée, un journal WAL et une seule copie dédiée. Il lit une trace aléatoire, restaure la copie en mémoire, purge chaque base, tronque le WAL, rouvre les bases, restaure à nouveau et recherche les octets de la trace dans les fichiers restants avant retrait du répertoire temporaire. Le relevé documente une suppression logique immédiate sur cette instance, sans tester une expiration programmée.

Le témoin doit encore obtenir de l’hôte autorisé les relevés de collecte et de rétention, couvrir les instantanés, les copies externes et les journaux CI, puis confronter les résultats de restauration à l’échéance commune. Aucun effacement physique ou distant déduit. Ce relevé seul est insuffisant pour renseigner pvPurgeFictive ou débloquer l’essai.

### Complément pour le témoin indépendant · fichiers privés

Dans le dossier privé du constat, joindre à « isolement » un objet pieces. Ses clés cloisonnement, sorties et destinations contiennent les SHA-256 des trois fichiers homonymes sans extension. Ils documentent respectivement la séparation de l’hôte et des accès, la restriction des communications et la liste exhaustive des destinations de collecte et de copie.

Pour chacun des quatre canaux application, hebergeur, ci et sauvegardes, ajouter à son observation un objet pieces. Chaque clé désigne l’empreinte du fichier canal-clé, par exemple hebergeur-parametres. Fournir parametres (collecte et rétention effectives), recherche (trace après échéance), restauration (résultat sur copie privée ou preuve d’absence de mécanisme de restauration), puis avant si collecte, sinon nonCollecte. Produire les empreintes des observations et du PV en dernier. Refuser les captures comportant des secrets. Ne déposer aucun justificatif privé sur GitHub.

Exécuter localement node pieces-externes.mjs CHEMIN_DOSSIER. Les 19 correspondances documentaires ne garantissent ni authenticité ni suppression. Le témoin vérifie chaque origine, la couverture des copies, la chronologie commune et signe ses conclusions indépendamment. Sans preuve sur une destination ou si la rétention dépasse sept jours, maintenir la suspension.

## Assemblage hors ligne du constat externe

Le témoin est désigné. Conserver les originaux et observations anonymisés sur son support privé. Avant signature, exécuter depuis ce dossier `node assembler.mjs /chemin/entrees /chemin/sortie-neuve`. Les sept fichiers JSON de travail portent les noms dossier.json, isolement, pvPurgeFictive, application, hebergeur, ci et sauvegardes. Le témoin renseigne les faits et horaires UTC, le scénario, les rôles et la même empreinte de trace dans les observations et le PV. Les champs de liaison calculés peuvent être omis. Une empreinte préremplie contradictoire bloque la constitution du dossier. Les 22 pièces sources comprennent gratuité, mandat, paquet et les 19 justificatifs externes listés ci-dessus. Aucune pièce réelle dans GitHub.

La sortie doit être un dossier neuf sous garde privée. Les originaux restent intacts. En cas d’erreur, ne pas utiliser une sortie partielle. Le témoin compare les relevés aux paramètres réels, vérifie notamment la récupération depuis sauvegardes et établit son propre PV. L’assemblage ne démontre ni l’absence de collecte ni l’effacement. Aucun essai distant ou effacement automatique.

### V142 · Équipe par lot et distribution
Dans Projets, choisir la campagne, le jalon STOCK puis une activité planifiée. Seul un responsable ayant la gestion du projet et accès aux activités et bénévoles peut enregistrer ce lien interne pour un bénévole actif confirmé. La date, le projet, le bordereau et l’affectation sont relus à l’enregistrement. Après réalisation, le droit de présence permet de consulter le statut. Un changement de date ou de lot nécessite une nouvelle planification. Le jalon historique subsiste. Aucun bénévole n’acquiert un droit applicatif par ce lien et aucune distribution n’est validée.

### V145 · Rapprochement terrain
Pour une distribution limitée à une activité réalisée, sélectionner le lot et cette activité dans Équipe par lot et distribution. Le contrôle exige des affectations confirmées, les accès projet, équipe, activités, présences et finance. Fournir le dernier export DOSSIER du stock et le CSV dont il contient l’empreinte. Seuls les agrégats figurent dans le constat exportable, avec références techniques de projet et activité. Les présences sont rapprochées des affectations affichées. Recharger le projet après changement d’équipe. Un gestionnaire peut reprendre la synthèse dans le jalon daté et documenter la réponse aux écarts. Aucun mouvement de stock, preuve de remise ou mandat de responsable n’est créé.

### V148 · Traitement des écarts par lot
Dans Projets et campagnes, ouvrir le suivi des écarts par lot. Le gestionnaire prépare un jalon SUIVI rattaché à l’empreinte du dernier DOSSIER en écart. Remplacer les indications de saisie par la fonction responsable et la mesure corrective, sans nom. Un suivi antérieur ou lié à une autre empreinte ne clôt pas ce constat. L’état « Clos » décrit le suivi déclaré. Il ne vaut ni visa de mandat ni mouvement de régularisation.

### V150 · Suivi documentaire des écarts
Le responsable disposant du droit projects.manage peut préparer une réponse puis rattacher une empreinte SHA-256 au dernier suivi daté. Le rapprochement porte sur le constat, la date de réponse et le lot du projet. Une nouvelle réponse exige un nouveau rapprochement. Sont exclus du compteur documenté les doublons de preuve entre jalons PREUVE du projet et les pièces sans lien exact. La saisie est déclarative, la concordance du fichier doit être vérifiée localement. Aucun original téléversé, aucune habilitation terrain déduite de la réponse.
C8-TX-01 reste distinct. Pour le témoin désigné, obtenir le relevé d’isolement et les preuves datées de rétention et purge de chaque canal externe, sauvegardes comprises, sous sept jours maximum. Aucun essai distant engagé.

### V152 · PR 433
Le jalon AVIS lie la référence et le motif à la réponse datée et à son justificatif. Une nouvelle réponse rend l’ancien avis historique. Aucune validation dans le navigateur. Le contrôle privé inspectReview vérifie les auteurs, le droit de rapport, le lot explicitement couvert par lots, la période et le rapprochement de la référence avec les originaux de gouvernance. Il ne délivre pas de visa. Aucun déploiement de service privé. Restent la confirmation du périmètre des actes, la preuve externe de rétention et le constat du témoin désigné.

### V155 · PR 436
La consultation du dernier avis et l’export des quatre références sont publiés. Le contrôle privé exige un instantané complet et actuel, la correspondance du dossier avec le projet et le lot, des mandats dans leur période, des auteurs distincts et les actes à jour. Une décision non vérifiable reste sans effet. Les champs de liaison et la portée campaign.regularisation doivent être confirmés par l’autorité compétente. Aucun droit créé. La vérification des actes réels, les preuves externes et le constat C8-TX-01 ne sont pas acquis.

### V157 · Pièces à présenter au contrôle

Conserver le JSON exact exporté depuis Projets. Le livre vérifie son empreinte sur le dernier constat en ligne. Présenter ensemble la réponse, la preuve, l’avis et la facture reliée au journal. Un avis ne vaut pas visa. La lecture privée reviewRequest accepte désormais les octets du dossier pour contrôler la dépense dans la même transaction de lecture après vérification de la décision. Aucun endpoint ouvert, aucun mouvement. Le témoin déjà désigné doit encore constater l’isolement, la rétention externe de sept jours au plus et joindre son procès-verbal. C8-TX-01 fermé.

### V158 · originaux et décision
Depuis Trésorerie, charger les JSON de Projets puis sélectionner les originaux du lot sous habilitation de gestion. Comparaison locale des empreintes de stock, facture, réception, distribution, retours et preuve de régularisation lorsqu’un avis courant la référence. Aucun nom ni fichier envoyé. Chaque lot est comparé au constat chargé.
En privé, constat158.mjs rapproche les originaux du dossier exporté et la demande de vérification V155. L’hôte doit fournir un lecteur de confiance et les droits actualisés du responsable. Test ciblé du raccord avec transaction fictive unique, refus si pièce manquante, doublon, autre preuve ou référence de décision non vérifiée. Aucun constat institutionnel émis. C8-TX-01 suspendu.

### V159 · du lot aux quantités constatées
Dans le livre, ouvrir Ramadan et Tabaski et sélectionner les dossiers exportés depuis Projets. Pour un lot, joindre ensemble le bordereau de stock JSON, le CSV des distributions et les pièces disponibles. Le contrôle recalcule les écarts du constat, les quantités nettes, le stock et les retours couverts par des fichiers effectivement présentés. Il suspend la comparaison si les sources ne justifient pas les chiffres du dossier. L’export local omet les identifiants des bénéficiaires. Toute correction exige un nouveau constat et un nouvel examen des références. Un avis ne vaut pas visa.

### C8-TX-01 · usage privé du témoin désigné
Après assemblage des originaux sur le support privé, exécuter localement « node fiche159.mjs CHEMIN_DOSSIER ». La sortie non signée reprend les empreintes et mesures déclarées contrôlées par pieces-externes.mjs. Une discordance interrompt la production. Le témoin vérifie personnellement l’hôte, les horodatages et la rétention des quatre canaux, puis consigne les limites et son constat séparément. Aucun document réel collecté ici. Aucun lancement ou effacement distant.

### V160 · État consolidé des dossiers sélectionnés
Depuis le livre, importer ensemble les dossiers de campagne. La synthèse regroupe les lots par projet et compte les achats reliés, les écarts de stock ou de retour, les lots à examiner et les avis sans visa. Si plusieurs lots revendiquent la même dépense, elle est exclue du montant et doit être examinée. L’export sous gestion permet de retrouver le constat, la réponse, la preuve et la référence d’avis de chaque lot. La synthèse ne couvre pas les dossiers absents de la sélection. Les catégories d’anomalies se recoupent. Aucun cumul de quantités de natures différentes et aucune décision transactionnelle.

### V161 · Examen de l’avis
Sous habilitation, ouvrir le lot rapproché dans la trésorerie et préparer la demande JSON. Le dépositaire utilise examiner de qualification/examen161.mjs avec les octets exportés, le dossier et les originaux. Le mandat provient du lecteur privé. Comparaison en lecture seule, sans valeur de validation. Export des quatre jalons vérifié sous Chromium, sept altérations refusées en recette isolée. Le constat indépendant et les preuves externes restent nécessaires.
V162 · Les quantités reçues, sorties et retournées, le solde déclaré et les écarts restent séparés par lot dans la synthèse de trésorerie. C8-TX-01 fermé.
