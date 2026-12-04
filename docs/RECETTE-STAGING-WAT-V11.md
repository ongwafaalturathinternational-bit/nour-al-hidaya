# Qualification staging WAT v1.1

## Candidat et périmètre

- Candidat applicatif avec un APK et un paquet web associés au même commit : PR #162, `c3926308d631b93302da1c2574971d9a19b63365`.
- Sommet technique de la pile : PR #163, `1666bae8c4f66b90faaeff3d3f330b9b06e47912`. Ce delta porte sur GitHub Actions. Conserver le SHA #162 pour identifier les paquets déjà construits.
- Point d’entrée web prévu : `https://wat-connect-staging.ongwafaalturathinternational.workers.dev/`. Le déploiement du 21 novembre signalé par la coordination ne qualifie pas #162. L’URL Agenda dédiée reste à confirmer.
- Cloudflare confirmé en lecture seule : déploiement `96c4df78-a900-4a7e-8230-1ae8625e347e`, version `bd47ee7f-f1e6-457f-8248-4a18cdaafbe4` à 100 %. Refaire le relevé juste avant une publication.

## Empreintes vérifiées pour #162

| Artefact | SHA-256 |
|---|---|
| [ZIP web](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/46495153290/artifacts/15412344973) | `052d497fbd28a5fbc4bdf8f3b9fba7a471eb89c22cd334e065313a129220ac23` |
| [ZIP Android](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/46495153290/artifacts/15413054870) | `ac79c0040528a40fb9aab7314dbc85f404dec83f7194fe72d6a7047fe97ae9cd` |
| APK extrait | `46ff6d7e138245dd4edc7be31d9a052ec24be12b6c17351c71a948e16f95a57a` |

Le marqueur Firebase et les fichiers Finance, Nour et service worker concordent entre les deux paquets. L’APK actuel utilise l’identifiant Capacitor `org.wafaalturath.watconnect`. Réserver l’installation de cette génération à un appareil ou profil de recette sans installation ni file de production. Une variante d’identifiant isolée devra faire l’objet d’une recette de coexistence et de migration des files de staging.

Les nouveaux APK issus du workflow d’isolation utilisent `org.wafaalturath.watconnect.staging`. Vérifier l’identifiant publié par le build avant installation. Les deux applications utilisent des espaces de stockage Android distincts. En cas d’écritures de staging en attente dans l’ancienne application, laisser cette installation en place et terminer sa synchronisation dans son environnement d’origine. La nouvelle application démarre avec son propre stockage. Tester la coexistence sur appareil de recette avec données fictives avant diffusion.

## Contrôles préalables

1. Rattacher le ZIP web et le ZIP Android au SHA exact dans GitHub Actions et comparer leur SHA-256 aux empreintes de GitHub. Relever à part l’empreinte du fichier APK extrait.
2. Dans le paquet, confirmer le marqueur staging avant l’initialisation Firebase. Vérifier côté navigateur et APK le projet Auth, le projet Firestore et le bucket réellement sélectionnés. Les noms attendus sont `wat-connect-staging`, `wat-connect-staging.firebaseapp.com` et `wat-connect-staging.firebasestorage.app`.
3. Dans la console staging uniquement, relever les versions des règles Firestore et Storage, les domaines Auth, les comptes fictifs et les permissions effectives. Tester un accès autorisé et refusé dans chaque service utilisé. La sélection du projet dans le code et les tests sur émulateur ne prouvent pas la configuration distante. Ne pas utiliser de compte ni de données de production.
4. Confirmer la cible Cloudflare, l’accès de recette et un identifiant de version à afficher dans le paquet staging avant publication. L’identifiant doit correspondre au commit du paquet, sans être déduit de la date de mise en ligne. Le workflow actuel publie depuis une branche historique et reconstruit le paquet ; aucune promotion de #162 ne doit être déduite de ce workflow.

Le build de qualification ajoute le SHA visible au pied du portail dans les nouveaux paquets staging. Attendre les artefacts du nouveau SHA pour une publication avec marquage intégré. Confirmer avant publication le droit sur le Worker dédié, le droit de retour arrière et l’autorisation de toute modification éventuelle des règles ou comptes Firebase staging.

## Scénarios sur comptes fictifs

| Référence | Contrôle attendu |
|---|---|
| #151 | Couper le réseau, mettre une progression et une saisie en file, recharger, rétablir le réseau et vérifier les deux écritures. En présence d’une lecture de file en échec, conserver le contenu brut et confirmer que le reliquat est rejoué. |
| DS003-A | Dans deux onglets, vérifier la réflexion récente après récupération du stockage et rechargement. Refaire le scénario avec et sans Web Locks. Relever séparément l’ordre des réponses et la valeur finale Firestore. |
| #152 | Ouvrir un détail Finance avec A, puis changer de session depuis un autre onglet. Tester B sans accès puis avec un autre périmètre. Vérifier le dialogue, Ctrl+P, l’annulation de la boîte d’impression et une lecture tardive de A. |
| Reçu d’une création Finance | Interrompre le rechargement du registre après l’écriture et changer de session. Le message de confirmation et le reçu du premier profil ne doivent pas apparaître. Lors de la reprise autorisée, retrouver le même reçu avant de confirmer une nouvelle opération. |
| #153 | Confirmer que le client refuse les clôtures directes sur staging, que les historiques restent lisibles et qu’une écriture concurrente ne peut être figée par un instantané du navigateur. La clôture reste suspendue en attendant le service serveur. |
| Rapprochement Terrain–Finance | Après changement de révision Finance, vérifier que l’ancien rapprochement est signalé comme périmé. Un contrôle habilité à la nouvelle révision et au montant courant permet de revalider la même liaison avec une trace distincte. Contrôler qu’une revue périmée est refusée et que deux demandes simultanées enregistrent une seule trace, sans modifier le périmètre, le stock ou l’écriture financière. |
| Invitation d’équipe | Vérifier l’adresse dans Auth, laisser expirer l’invitation WAT, puis demander une nouvelle remise confidentielle avec un gestionnaire habilité. Vérifier qu’elle ne demande pas une seconde validation de l’adresse, que seul le reçu courant peut être accepté et que l’activation reste une décision séparée. Après acceptation, laisser passer l’échéance et vérifier qu’une nouvelle remise ne remplace pas la preuve déjà acquise. Ce scénario est disponible sur les émulateurs. Le canal distant reste à qualifier. |

## Publication staging et retour arrière

La publication doit viser exclusivement le Worker `wat-connect-staging`. Avant publication, relever l’identifiant de la version actuellement active, vérifier que l’opérateur peut restaurer cette version sur ce Worker et faire confirmer la configuration Firebase distante. Conserver le même domaine et conserver les clés des files Nour dans les deux versions. Éviter toute effacement de données de site, désinstallation d’APK ou suppression des écritures locales. Vérifier la reprise d’une file fictive avant et après retour à la version précédente. Si cette compatibilité échoue, arrêter la recette et conserver le stockage pour rapprochement.

## Contrat serveur de clôture comptable

Les écritures de clôture passent par un service authentifié. Le service contrôle le rôle actif, le périmètre, l’identité du demandeur et l’identifiant stable de l’opération. Les politiques d’approbation, de délégation et d’exercice doivent être validées avec Work et l’organe compétent avant activation.

La clôture d’un compte exige zéro solde, zéro opération en attente et zéro mouvement futur. La clôture d’un exercice repose sur les écritures validées et exclut tout dossier encore en attente. Pour les deux périmètres, chaque mutation susceptible de modifier le résultat doit participer à la même coordination transactionnelle que la clôture. Une option consiste à maintenir, avec chaque mutation, un document de contrôle par compte et par exercice contenant l’état et une révision. Le service vérifie cette révision dans la transaction qui scelle l’instantané et écrit la preuve d’audit. Les clients ne peuvent modifier ni les états de contrôle ni l’instantané. Si les écritures historiques ne peuvent pas être rapprochées, la clôture est refusée.

Tester la concurrence entre mutation et clôture, le rejeu à identifiant identique, la perte de réponse, la révocation, un solde non nul, les mouvements futurs et les dossiers en attente. Évaluer la contention et le coût des documents partagés sur des volumes fictifs avant de choisir ce modèle. Une correction d’un exercice clos suit le circuit institutionnel validé et conserve la trace de l’état initial.

### Mutations Finance à migrer avant activation

Sur le candidat #166, `finance.html` ouvre des comptes et crée ou modifie des opérations, transferts, rapprochements et budgets. Les règles de #159 bloquent déjà les clôtures directes. Le contrôle de concurrence exige la migration des mutations suivantes :

| Registre | Périmètres à relire et mettre à jour |
|---|---|
| Comptes | Le compte et l’exercice d’ouverture. Le décompte des comptes à la fin d’un exercice dépend également des dates d’ouverture antérieures à sa date de fin. Fixer ce périmètre dans le schéma et le vérifier avant de sceller le décompte. |
| Opérations | Le compte et l’exercice de l’opération. Si le rattachement change, vérifier aussi les anciens périmètres. |
| Transferts | Les comptes source et destination ainsi que l’exercice. Mettre à jour les deux extrémités dans la même transaction. |
| Rapprochements | Le compte et l’exercice, y compris le compteur de dossiers en attente et le nombre de dossiers validés. |
| Budgets | L’exercice retenu pour le décompte du registre. Vérifier le périmètre quitté et le nouveau périmètre si l’exercice peut changer. |

Le module `lib/finance-closure.mjs` couvre la décision sur un état de contrôle relu. Il vérifie la révision, le rapprochement, la fin d’exercice, le solde, les écritures en attente et les mouvements futurs selon le périmètre. Il dérive le net annuel des totaux serveur. Avant raccordement, vérifier le périmètre approuvé avec Work, mettre en place la transaction de registre et les reçus idempotents, puis démontrer en émulateur que chaque mutation concurrente invalide la révision de clôture.

L’adaptateur serveur `workers/finance-api/src/closure-firestore.mjs` réserve ce raccordement au projet de staging. Dans une transaction, il relit la configuration de mise en service, les droits fournis par la politique serveur, le reçu et l’état du registre. Une clôture réussie met à jour le contrôle et le registre et crée son reçu et son audit. L’absence de configuration ou une migration incomplète ferme le service. L’adaptateur reste sans route publique. La politique institutionnelle et la migration des écritures du tableau ci-dessus sont nécessaires avant activation.

La CI exécute le test d’intégration en boucle locale avec l’émulateur Firestore. Il couvre le rejet d’un autre projet, la désactivation pendant la migration, l’annulation atomique en cas d’audit déjà présent, le rejeu concurrent, la révocation et la préservation d’un exercice historique.

### Raccordement des écritures et conditions de bascule

Le relevé du candidat #170 trouve neuf écritures directes dans `finance.html` : ouverture d’un compte, puis création et changement d’état pour chacun des quatre registres (opérations, transferts, rapprochements et budgets). Le budget peut être fermé par son gestionnaire, ce qui est distinct d’une clôture comptable. Les exports CSV sont en lecture seule. Aucun parcours actif d’import ou de rectification n’a été trouvé sur ce candidat.

L’adaptateur staging `workers/finance-api/src/register-firestore.mjs` relit la configuration, l’autorisation serveur, les anciennes données et les contrôles concernés dans la transaction. Il écrit le registre et une seule nouvelle révision par périmètre touché. Un transfert touche ses deux comptes. Le changement d’exercice ou de compte invalide aussi l’ancien périmètre. Une ouverture invalide les exercices ouverts concernés par le décompte des comptes et est refusée si elle modifierait un exercice déjà clos. Les imports passent par des créations groupées. La rectification crée une écriture liée à l’original conservé. Aucun import ni rectification ne peut écraser un document existant ou modifier un exercice clos par cet adaptateur.

Après mutation, les contrôles touchés portent `reconciled: false` jusqu’au recalcul serveur. Les écritures directes sont refusées par les règles si `registerMutationsEnabled` est activé. La clôture exige en plus `registerMigrationComplete` et `enabled`. Le changement de configuration doit être précédé du raccordement effectif de tous les appelants, de tests de parité métier et d’un recensement des écritures Admin qui contournent les règles Firestore. Maintenir `enabled` à faux pendant la migration, l’inventaire des historiques et le rapprochement. Si les écritures directes sont rouvertes pendant un retour arrière, reprendre l’inventaire et recalculer les contrôles avant toute nouvelle qualification.

### Concordance avec les transmissions Work 007 et 008

| Exigence | Conséquence pour la qualification de la clôture |
|---|---|
| Double signature | Pour les actes relevant des Statuts art. 9 et du RI art. 10, vérifier séparément les signatures du Président et du Trésorier général ou les délégations formellement admissibles. Les deux preuves doivent désigner la même révision et les mêmes pièces. Distinguer signatures et décision de l’organe compétent. |
| Contrôle indépendant | Identifier le préparateur et le contrôleur. Vérifier l’indépendance du contrôleur, l’absence de cumul Bureau et contrôle et la traçabilité du rapport à l’AGO, conformément aux Statuts art. 21 et au RI art. 17. Le contrôle ne remplace aucune des signatures. |
| Mandats, incompatibilités et révocation | Relire le mandat, son émetteur, la fonction, le périmètre, les dates, les exclusions et les déports (RI art. 22). Vérifier à la décision et à la délivrance de la preuve. Un droit numérique seul ne vaut pas mandat. Une révocation, un changement de pouvoir ou une révision modifiée impose une nouvelle instruction du dossier. |
| Réexamen et rectification | Conserver l’état scellé et ses preuves. Une correction autorisée crée un dossier lié et une nouvelle version selon le circuit validé par l’organe compétent. L’adaptateur actuel couvre l’écriture compensatrice sur un périmètre ouvert. |

Le point de décision serveur reçoit désormais l’identité, le périmètre, la révision et l’identifiant d’opération dans la transaction. La politique institutionnelle effective, l’authentification du service, le recalcul des contrôles et le branchement des écrans sont encore nécessaires avant activation. Cas à qualifier : même personne à deux postes, contrôle en conflit, mandat expiré, droit révoqué entre visa et clôture, pièces remplacées, approbation d’une ancienne révision et rectification d’un exercice scellé.

Le registre applique par défaut les périmètres d’équipe existants aux créations et aux validations. Il refuse l’autovalidation, le cumul de l’observation de contrôle avec une mutation et les périmètres retirés. Les modifications génériques, les imports et les rectifications restent fermés par défaut. La fermeture d’un budget est traitée comme une modification autorisée sur un budget actif. La validation des champs et des transitions, l’authentification du service et les mandats de clôture relèvent des composants appelants à qualifier avant toute bascule.

### Neuf voies raccordées pour la qualification locale

Le client Finance passe ses neuf commandes à une interface commune. En mode de recette transactionnelle, cette interface remet la commande au service de staging avec un jeton de session et, pour une revue, l’horodatage exact de la version affichée. Le service relit les droits d’équipe, l’état du dossier et les références dans la transaction. Il produit les champs de traçabilité et les arrondis ne sont pas utilisés pour calculer les francs entiers. Le compte associé et le projet sont résolus dans leurs référentiels. Le rapprochement calcule le solde à la date du relevé et refuse la validation si la révision du compte diverge.

Les soldes recalculés, les totaux par exercice, les révisions et l’événement d’audit sont écrits atomiquement. Les transferts touchent les deux comptes. Les projections restent non rapprochées pour la clôture. Le reçu d’une création évite une nouvelle écriture pour un même identifiant, un même acteur et le même contenu. En cas de réponse perdue, le client réutilise l’identifiant lors d’une nouvelle tentative dans la même session et avec les mêmes champs. La reprise d’une création après rechargement ou depuis un autre appareil n’est pas qualifiée. Chaque lecture de registre borne le calcul à 500 pièces et refuse le calcul au-delà en attendant la qualification des volumes. Les pièces sans référence historique exploitable nécessitent un inventaire.

Garde-fous de recette : le service exige un émulateur Firestore local, l’identité fictive du projet staging et un indicateur explicite. Le client embarque le mode serveur uniquement si le build de staging reçoit `WAT_FINANCE_REGISTER_STAGING=true`. Les paquets ordinaires et la production utilisent les parcours antérieurs. Les règles de bascule existantes refusent les écritures directes après activation de la configuration. Les reçus et l’audit sont réservés au serveur. Les identités Admin et tout futur traitement hors application doivent faire partie du contrôle de bascule. Ni la configuration distante, ni la clôture, ni les actes institutionnels ne sont activés.

### Work 014/015 et SYCEBNL

La recette technique traite les neuf voies avec des pièces fictives. En exploitation, les voies 2 et 3 devront lier une version budgétaire applicable et un mandat valable à la date de l’acte. Pour les voies 8 et 9, conserver les actes séparés d’élaboration par le Bureau, d’adoption par l’AGO et de gestion dans WAT Connect. Les états historiques `actif` et `clos` du registre restent des états de gestion d’un budget de travail. La preuve d’adoption exige la version examinée et le PV de l’organe compétent. Pour les voies réservées, vérifier périmètre, délégation et dates, signatures distinctes si requises, contrôle indépendant, récusation et révocation. Une nouvelle révision ou une preuve remplacée rend les visas précédents inutilisables, tout en les conservant au dossier.

Chaque portefeuille de monnaie électronique conserve son compte et son rapprochement propres. Le scénario sur émulateur rapproche un portefeuille mobile et une caisse distincte par transfert, sans imputation automatique au plan de comptes. Work documente le regroupement BW et le détail en note 13 dans le système normal sous réserve du visa comptable applicable. La présentation SMT du compte 552 reste réservée au visa professionnel. Les projections opérationnelles ci-dessus suivent la trésorerie, les budgets et les opérations du registre. Les états réglementaires et les autres domaines comptables (patrimoine, stocks, fonds affectés) relèvent de leurs propres preuves.

[Approbations Work 014–015](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/blob/73dc627e9d15a16f1f7fbc8498250508f6426634/docs/APPROBATIONS-FINANCE-WORK-014.md) · [Matrice des exigences](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/blob/73dc627e9d15a16f1f7fbc8498250508f6426634/docs/MATRICE-EXIGENCES-WAT.md)

### Candidat Finance et Club Khuddam

La branche `codex/recette-finance-club-consolidee` s’appuie sur la pile Finance #171, #173 à #176 et reprend le correctif Club de #172. Les modifications de chaque lot restent disponibles sur leurs propres branches. Le scénario de recette distingue les preuves automatisées et les essais à mener sur une installation staging attestée.

| Parcours | Contrôle |
|---|---|
| #151 et #152 | Changer de session pendant une lecture ou une action asynchrone. Vérifier le formulaire Club, le détail Finance et l’impression avec deux comptes fictifs. |
| #153 | Tester les neuf écritures, le refus de version périmée, le rejeu, la concurrence d’onglets et les soldes après rechargement. L’adaptateur HTTP du candidat est réservé à l’émulateur, avec les clôtures suspendues. |
| DS003-A | Exécuter les scénarios Nour et Agenda concernés avec deux sessions, sortie réseau, retour en ligne et rechargement. Conserver les files locales. |
| Nour Al-Hidaya | Exécuter les suites d’inscription assistée et de synchronisation disponibles localement. En recette distante, vérifier les profils agent et lecteur, le rejeu d’une inscription, une perte de réponse et la reprise hors ligne. |
| Web et Android | Comparer le SHA affiché, les empreintes des archives, les pages Finance et Club et le marqueur Firebase. Vérifier l’identifiant Android de staging. L’installation et le changement de session sur téléphone physique constituent un essai séparé. |

Les quatre écarts restent ouverts. L’authentification Firebase distante et la vérification de l’isolation effective du projet, des règles déployées et des comptes de test restent reportées jusqu’à l’intervention sur GEMINI-GROUP.

### Reprise d’une création après rechargement

En mode transactionnel de recette, la réservation d’un identifiant est écrite dans IndexedDB avant l’appel. L’empreinte associe le compte de session, la collection et les champs de la commande. Le stockage conserve seulement l’empreinte et l’identifiant opaque. Les onglets de la même origine sérialisent cette réservation. Si la réponse est perdue, ressaisir les mêmes champs depuis le même navigateur et le même compte. Le serveur relit les droits, vérifie l’empreinte et retourne le même reçu avec la mention de rejeu. Ce rejeu ne produit ni nouvelle écriture ni nouvelle révision. Après affichage du reçu, le client libère la réservation de la commande.

Sur un autre appareil, une autre origine ou après effacement du stockage de site, la réservation n’est pas reprise. Un nouvel acte de même contenu reste possible après confirmation du premier. Aucun formulaire ni jeton n’est conservé dans cette base. Une panne de stockage empêche l’envoi en mode transactionnel. Les règles d’activation et l’isolement de l’émulateur restent applicables.

### Volume des projections Finance

Les lectures identiques sont réutilisées à l’intérieur de la transaction et relues lors d’une nouvelle tentative. Le calcul actuel s’arrête au-delà de 500 lignes par requête ou dans sa projection, de 2 500 lignes lues cumulées pour former une projection ou de 32 contrôles ou mutations. Il s’agit de bornes applicatives de recette. Le refus `register_capacity` laisse la révision, le reçu et l’audit dans leur état précédent. Les requêtes déjà lancées peuvent terminer avant le refus.

Le scénario d’émulateur relève les durées à vide, à 100 pièces et à 498 pièces avec deux créations simultanées. Une fois 500 pièces présentes, la création suivante doit être refusée. Les mesures qualifient le calcul et la contention locale avec données fictives. La recette distante devra distinguer temps de réponse et nombre de lectures, mesurer les latences par percentile, les reprises de transaction et les réponses refusées sous charge, et vérifier les quotas sur le projet cible. Firestore documente une limite de 10 Mio par requête et une durée maximale de transaction de 270 secondes, dont 60 secondes d’inactivité. [Limites Firestore](https://firebase.google.com/docs/firestore/quotas)

Pour des volumes supérieurs, qualifier des agrégats par compte et par exercice mis à jour par mouvements, avec contrôle des révisions et rapprochement périodique sur le registre. Le calcul de contrôle doit relire la même révision avant d’accepter un agrégat et signaler un écart ou un retard. Une projection dépassée ou non rapprochée ne peut autoriser une clôture. Les clôtures restent suspendues.

### Lecture des actes institutionnels

Le lecteur préparatoire reçoit la révision et l’empreinte des pièces de l’acte à exécuter, ainsi que la lecture de la transaction appelante. Il recoupe le dossier et sa politique avec les visas, mandats, délégations, versions budgétaires, décisions et procès-verbaux. Une décision doit correspondre à l’acte et à sa révision et figurer au procès-verbal du même organe. L’adoption d’un budget de travail par l’AGO se lit sur la décision de la version applicable. Une politique proposée ou une pièce non vérifiée est refusée. La révocation et les incompatibilités sont réévaluées lors de la lecture.

Les collections sont privées. Le marqueur de vérification doit être attribué par un futur circuit institutionnel habilité et traçable après examen de la pièce originale. Le lecteur n’attribue pas ce marqueur, n’ajoute aucun droit et ne met à jour aucune pièce. Les essais utilisent une carte de documents fictifs et les refus d’accès client de l’émulateur. Reste à qualifier l’autorité de versement des preuves, les sources des actes et la conservation des versions avec Work. Le lecteur n’est raccordé à aucune route activable.

### Passerelle et circuit de vérification en recette isolée

Sur émulateur, la passerelle relit les preuves dans la transaction et les lie à l’agent habilité et à l’empreinte de la commande exacte, y compris son identifiant. Le contrôle intervient avant la mutation et avant la restitution d’un reçu existant. L’audit conserve le dossier et sa révision. Les essais des neuf voies utilisent désormais des dossiers et des politiques exclusivement fictifs. La passerelle n’offre plus de mode HTTP de dérogation. Le paquet standard garde la passerelle désactivée.

Le raccordement préparatoire de l’écran remet au futur fournisseur habilité la collection, l’action, l’identifiant et l’empreinte de la commande. L’écran vérifie l’empreinte et joint uniquement l’identifiant du dossier, sa révision et l’empreinte des pièces. Le fournisseur n’est configuré dans aucun paquet standard. En son absence ou si le dossier correspond à une autre révision, aucune demande de mutation n’est envoyée. La passerelle conserve sa propre vérification institutionnelle.

L’indicateur de recette actif exige que l’environnement et l’identifiant Firebase soient tous deux ceux de staging. En cas de divergence, l’écran bloque la demande avant tout appel et ne réutilise pas l’écriture directe. Les paquets standards gardent leur parcours courant hors de ce mode.

Un identifiant rejoué avec le même contenu et des droits valides restitue le reçu initial. Deux commandes aux champs identiques, dotées d’identifiants et de dossiers distincts, créent deux écritures. La version actuelle du navigateur attend la confirmation de la première réservation avant de permettre une nouvelle saisie identique depuis le même compte et la même origine. La révocation empêche également le rejeu d’un reçu.

Le circuit à qualifier avec Work commence par le dépôt de l’original et la référence de l’organe ou de l’auteur compétent. Le Secrétariat rapproche mandat, délégation, décision et procès-verbal. La preuve de signature demeure distincte du contrôle indépendant. Pour le budget, conserver la version préparée par le Bureau et la décision d’adoption de cette version par l’AGO. L’organe ou le rôle compétent désigné pour chaque pièce doit vérifier son origine, ses dates et son périmètre avant le versement d’une version vérifiée. Un retrait ou une nouvelle version reste traçable et rend les visas concernés périmés. Aucune habilitation réelle ni écriture de pièces n’est ouverte par ce lot.

### Reconstruction et comparaison des agrégats

L’adaptateur d’émulateur reconstruit le solde ou les totaux depuis le registre et compare la projection au contrôle d’une révision précise. Il conserve un rapport interne avec ses écarts, sa date et sa révision. Le contrôle d’origine garde son statut de rapprochement. Une révision périmée ou un droit retiré ne produit aucun rapport. Le calcul partage le même lecteur transactionnel et ses caches avec le registre. Les tests qualifient les bornes à 500 et 2 500 lignes ainsi que les refus au-delà de 32 périmètres ou mutations. Les mesures de latence antérieures à 500 pièces restent des observations de l’émulateur.

Le rapport distingue la concordance des montants en XOF de celle des décomptes, pour le contrôle courant et pour la projection incrémentale. Une mesure absente ou périmée laisse la comparaison incomplète. Un écart avéré est signalé séparément. La concordance des montants seule ne suffit pas à qualifier la parité et le rapport ne modifie jamais le contrôle de clôture.

Le modèle incrémental suivant doit porter la révision précédente et suivante sur chaque mouvement agrégé. La reconstruction doit pouvoir comparer le résultat à la même révision depuis le registre et rendre compte des écarts avant tout usage comptable. Un recalcul coûte des lectures même lorsque sa projection est refusée. La réduction de ces lectures et le débit distant restent à mesurer sur les charges autorisées. Aucun mécanisme de reconstruction distante ou de clôture n’est ouvert.

Le décompte des comptes à la fin d’un exercice et de ses budgets utilise un comptage Firestore dans la transaction. Le calcul ajuste le résultat avec les états avant et après de la mutation. Les bornes de volume restent applicables. Les montants et les statuts qui nécessitent une validation de détail sont toujours relus sur le registre. Le comptage renvoie un total au service et sa facturation dépend des entrées d’index parcourues. Aucun coût ni débit distant n’a été mesuré. [Agrégations Firestore](https://firebase.google.com/docs/firestore/query-data/aggregation-queries)

La passerelle d’émulateur maintient un agrégat de contrôle par révision pour les soldes des comptes et les recettes en espèces, en nature et les dépenses d’un exercice. À révision et date de calcul identiques, elle applique les différences entre les écritures avant et après, puis compare à un recalcul complet, dans la transaction. Une divergence refuse l’écriture. En l’absence de base exploitable ou au changement de date d’un compte, le recalcul reconstitue la base. Les rapports de reconstruction distinguent la projection du registre et l’agrégat incrémental. Ce lot qualifie la comparaison sur les deux calculs. Le passage à un calcul incrémental seul, son coût et son débit restent à qualifier.

[Transmission Work 007](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/blob/14068ff116f5b1b65c6accb08762aa09bc6a048f/docs/TRANSMISSION-WORK-007.md) · [Avis Work 008](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/blob/0dfdfe6534610fb3c5af78b8e99f16a55bb22e09/docs/AVIS-WORK-CLOTURE-008.md)

### Procès-verbaux du Secrétariat

Le modèle de recette lie à une révision l’organe, la convocation, les présents, les procurations, la preuve du quorum, l’ordre du jour, les votes et les pièces GED. Les décisions portent l’élément d’ordre du jour et le responsable d’exécution. Le calcul d’empreinte conserve la révision précédente et invalide les signatures après modification. La preuve du quorum est une référence à une pièce vérifiée par le circuit compétent.

La qualification du PV exige le Secrétaire général auteur et le Président, avec des signatures distinctes, les mandats vérifiés pour l’organe et une politique effective. La proposition et l’exécution d’une décision suivent leurs propres conditions. Les tests utilisent des personnes et actes fictifs. Reste à raccorder les actes source et la GED à un registre habilité en concertation avec Work. [Circuits Work 011](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/blob/73dc627e9d15a16f1f7fbc8498250508f6426634/docs/RECETTE-ET-CIRCUITS-WORK-011.md)

### Vérification des originaux sur émulateur

Le service interne sépare le dépôt, la vérification d’une empreinte et la qualification du PV. Ses règles de recette demandent une habilitation par action et par organe et empêchent le déposant de vérifier sa propre pièce. L’attestation est écrite une fois pour l’identifiant et la version inspectés. La révision du PV contient les références, versions et empreintes de sa convocation, de la preuve du quorum, des procurations, des votes et des pièces GED. Les essais vérifient aussi les actes source de la politique, des mandats, d’une délégation et des signatures.

La qualification relit ces attestations et les mandats en vigueur. Le remplacement d’une pièce ou le retrait d’un pouvoir écarte une nouvelle qualification ou un rejeu de l’ancienne. Les versions et traces déjà émises restent consultables par le futur circuit habilité. Le résultat porte sur le PV et les identifiants des délibérations. L’approbation et l’exécution d’une décision restent des actes distincts. Le service traite des empreintes et références fictives sur émulateur. Le contrôle de l’original binaire, les rôles officiels de vérification, le versement GED et la remise aux destinataires restent à qualifier avec Work.

### Suivi d’une décision sur émulateur

Le suivi accepte une preuve d’exécution seulement si une autorisation distincte, en vigueur, désigne le responsable, la décision et la révision du PV qualifié. L’autorisation et la preuve d’exécution renvoient à deux originaux vérifiés. Le service relit la décision, le PV et leurs références dans la même transaction. Un droit retiré ou une décision devenue caduque bloque une nouvelle saisie. Un rejeu identique restitue la confirmation existante. Le suivi consigne une preuve, sans exécuter l’acte ni attribuer le statut exécutoire à une proposition. Le raccordement à l’organe et au registre habilités reste conditionnel.
