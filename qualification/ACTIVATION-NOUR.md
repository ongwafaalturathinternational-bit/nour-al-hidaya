# Nour · décision réservée sur le registre des devoirs

**Aucune activation distante.** V137 publie le Web et conserve le serveur antérieur. La PR 416 contient la passerelle et la classe candidate sans migration, sans liaison, sans route montée. Le mode de démonstration V136 est préservé.

## Preuves disponibles

- [Sources 416](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/416), [CI API](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53073107068), [publication Web](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53074331408).
- Miniflare 4.20251011.1 et workerd, SQLite local. Contrôles de périmètre, rejeu d’une remise, identité fictive, refus d’attestation et de mandat révoqué. [Interface](interface-nour137.mjs) du paquet dans quatre contextes Chromium, correction privée avant publication, restitution sur une seconde session et exclusion de l’autre groupe. Les attestations et comptes réels restent à qualifier. Les tests CI Node et le test navigateur local sont distincts.
- Pour reproduire uniquement après changement, depuis les sources 2500338, exécuter une copie du script avec Node 24, Miniflare et Playwright disponibles dans son chemin de modules, variable WAT_MODULE pointant vers lib/wat-nour-write-receipt.mjs extrait du paquet vérifié. Chromium local, réseau intercepté.

## Complément technique après V139

[PR 419](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/419) · 46206f87d22f4c8a270afa7cf6819c6f8cf6efac · commande `node scripts/nour-workerd137.mjs --trial` avec Miniflare 4.20251011.1. Réussite locale sous workerd SQLite. Deux emplacements fixes, compteur partagé dans le premier objet. Sur 80 réservations concurrentes après 23 appels consommés, 77 admises. Refus de la 21e demande de mutation, de la seconde attribution dans un groupe, d’une fenêtre expirée ou supérieure à deux heures et du changement d’ordre des groupes. Aucun branchement distant.

Les requêtes admises à la passerelle sont comptées avant authentification. Les mutations sont décomptées après résolution des droits et avant transfert privé. Les limites portent sur les commandes entrantes. Elles ne mesurent ni les invocations internes ni la taille physique SQLite, les index ou les sauvegardes. Prévoir une marge séparée pour ces ressources. Interdire le remplacement du namespace et la remise à zéro des compteurs pendant l’essai. La preuve des contrôles avec identités et attestations effectives reste à joindre.

## Avant toute autorisation

1. Confirmer sur le compte de l’ONG le forfait **Workers Free** sans bascule payante. La valeur de configuration « standard » ne prouve pas le forfait. Joindre le constat daté du plan et des quotas disponibles. [Tarification Cloudflare](https://developers.cloudflare.com/durable-objects/platform/pricing/). Utiliser uniquement une classe SQLite sur Free avec arrêt aux limites et sans mise à niveau. Fixer nombre d’essais, plafonds de requêtes, volumes et durée. Si coût nul non démontré, arrêt.
2. Fournir par canal privé un lecteur serveur de mandats agréés, en lecture seule. Résoudre à chaque opération identité Firebase vérifiée, révocation, App Check, inscription, groupe, leçon visée, enseignant, dates et actions permises. Restreindre le registre à des profils fictifs distincts. Aucune confiance dans un en-tête d’essai. Refuser toute incohérence ou indisponibilité. Vérifier la révocation en cours de session.
3. Fixer les délais pour copies, corrections, reçus et sauvegardes, y compris restauration à un instant antérieur. Documenter la suppression et ses limites. Aucun brouillon privé, aucun envoi automatique. La V137 gardait la commande incertaine en mémoire. La V138 ajoute une reprise chiffrée. Le client historique de stockage en clair reste hors interface. La reprise après fermeture a été qualifiée dans Chromium. La purge sur appareil hors ligne reste à encadrer.
4. Préparer un environnement de recette sans liaison production. Vérifier la limite de taille avant lecture HTTP, le refus des mutations sans mandat, la séparation et le bornage des listes, la conservation minimale des reçus et l’absence de journaux contenant des données de copie. Tester la route de bout en bout avec le lecteur approuvé avant exposition. Conserver les neuf leçons en attente et les 44 questions hors diffusion.
5. Après décision seulement, créer le namespace de recette SQLite dédié, vérifier le routage privé et ouvrir l’accès aux seuls comptes autorisés. En cas de réserve, couper les envois, retirer la route puis revenir à la version Web et serveur immédiatement antérieure. Préserver les reçus pour rapprochement avant toute suppression. Le retour de version ne supprime pas les données du namespace.

## Complément V138 · qualification et conditions suspensives

Le [lecteur](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/blob/6f39183cdb3d35ecfd41d78aa591678653a959fe/workers/learning-api/src/homework-mandates.js) croise à chaque demande le lien approuvé de recette, l’inscription active, le bénéficiaire, la période, le groupe, le programme, la structure, staffAccess et learningStaffAssignments. Le fournisseur des liens approuvés doit venir du dépositaire, jamais du navigateur. Les droits d’évaluer et de publier sont distincts. Aucun nouvel accès accordé. Le test d’intégration réel de Firebase et App Check est encore nécessaire.

Un seul emplacement chiffré par contexte pour une consigne ou une commande en attente, distinct des files administratives. Reprise manuelle avec la même phrase et le même identifiant, sans conservation de phrase. Le client retire la commande après concordance de la clé et du devoir dans le reçu. Une commande expirée à 24 h est éliminée à la prochaine consultation du contexte. Un appareil définitivement hors ligne impose une purge manuelle du profil de recette. Le test de fermeture couvre une page Chromium sur le même profil, pas un téléphone physique. Aucun envoi aux utilisateurs réels.

### Gratuité

[Tarifs officiels Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) et [limites](https://developers.cloudflare.com/durable-objects/platform/limits/). Pour Workers Free avec SQLite uniquement, 100 000 requêtes et 13 000 Go-secondes par jour, 5 millions de lignes lues et 100 000 écrites par jour, 5 Go cumulés, 1 Go par objet. Les quotas sont partagés au niveau du compte. Le dépassement sur Free expose au refus de service. Ce n’est pas une permission de consommer la totalité du quota.

**Forfait du compte non prouvé.** Ni la valeur API « standard » ni un montant de facture nul ne démontrent Workers Free. Exiger un constat daté masqué de Workers & Pages indiquant Workers Free pour le compte ONG et l’état des quotas, et la preuve d’absence de facturation variable pour les services Firebase utilisés. Le dépositaire conserve les originaux. L’activation reste interdite sur compte payant, statut inconnu, marge insuffisante ou changement de forfait.

### Limites de la recette proposée

- Une fenêtre de deux heures à compter de l'ouverture consignée en UTC. Un namespace SQLite distinct de tous les services existants. Deux groupes TEST-G1 et TEST-G2, un formateur TEST-F1 et deux apprenants TEST-A1, TEST-A2 chacun dans son groupe. Aucun rattachement de comptes réels. Les alias servent de références de constat, jamais d’identités de confiance. Une seule leçon déjà visée, numéro 1. Deux devoirs au total.
- Plafonds internes pour la fenêtre entière de 100 appels de passerelle, 20 mutations, 2 objets, 1 Mio de contenu et 24 576 octets par requête. Les appels refusés et reprises comptent. Le compteur atomique et la limite temporelle ont été éprouvés localement. Vérifier leur installation et le verrouillage de la configuration avant ouverture. En cas de compteur inaccessible, d’échec d’attestation, de changement de plan ou de dépassement, refuser avant écriture et fermer la route. Ces plafonds proposés ne constituent pas actuellement un coupe-circuit déployé. La gratuité dépend du forfait verrouillé sans bascule payante, pas d’une alerte budgétaire.
- Écritures de recette seulement. Contrôler les pièces d’identité technique côté serveur, l’échéance et le retrait de mandat. Rejouer une seule remise après coupure, vérifier la note invisible avant publication, la restitution sur un second appareil et le refus intergroupe. Aucune transmission de jeton, copie ou note dans les journaux, preuves ou dépôt.
- Conserver les données actives jusqu’à la fin de la fenêtre puis retirer les entrées des deux objets, leurs index, clés de rejeu, reçus et caches dans les 24 h suivant leur création. Sur chaque appareil, retirer explicitement la file de recette. Vérifier les lectures vides après réouverture. Désactiver toute collecte de contenu. Produire un PV agrégé sans identifiants ni empreintes de réponses, conservé 30 jours sous garde du dépositaire. Aucun export externe de contenu.
- La purge logique ne détruit pas les sauvegardes du fournisseur. Faire documenter avant activation le délai de restauration SQLite, y compris la récupération ponctuelle, ainsi que la rétention des journaux techniques. Proposer au maximum 30 jours pour les copies résiduelles de cette seule recette, sans restauration hors incident autorisé. Refuser tout canal inconnu ou délai supérieur. Consigner la vérification en fin de période. Cette proposition ne change pas la limite C8-TX-01.

### Arrêt et retour

Avant ouverture, inscrire l’identifiant de la version active, le paquet, les liaisons et les paramètres de référence. Couper les mutations, fermer la route, désactiver la liaison, rétablir le Web et le serveur de référence par la publication protégée puis contrôler les empreintes, l’absence de route, le trafic à 100 % et les accès ordinaires. Prévoir la procédure de purge administrative séparée avant retrait du dernier accès à l’objet. Ne pas révoquer de droits réels ni effacer des ressources partagées. Aucun retour logiciel ne démontre une purge physique.

## Autorisation présidentielle unique proposée · NH-DO-01

Je soussigné(e), représentant la Présidence de l’ONG Wafa Alturath, autorise exclusivement sur wat-connect-staging la création d’un namespace Durable Object SQLite de recette dédié aux devoirs Nour Al-Hidaya, sa liaison temporaire et la qualification des deux groupes et trois identités fictives décrits ci-dessus. Cette autorisation est valable pour une seule fenêtre de deux heures, à ouvrir dans les sept jours suivant signature, à coût strict de 0 FCFA.

L’autorisation ne prend effet qu’après consignation des preuves du forfait gratuit, de la marge de quotas, des arrêts automatiques, du périmètre des trois comptes fictifs, de leurs mandats, du contrôle Firebase et App Check, de la rétention effective, de la procédure de purge et du retour arrière. J’approuve les plafonds et délais du présent dossier uniquement dans ce périmètre. Si une preuve manque ou une limite est franchie, Codex doit maintenir ou remettre le service à l’arrêt.

Sont permis l’attribution, la remise volontaire, la correction privée, la publication explicite, la restitution individuelle, la vérification du refus intergroupe et la reprise après interruption. J’autorise le retrait des seules données de cet essai conformément à la procédure consignée. Je n’autorise aucune exploitation réelle, modification des droits ou des règles Firebase, diffusion de contenu en attente de visa, fusion sur main, facturation ou intervention en production. Toute prolongation exige une nouvelle décision.

Décision de la Présidence ____________________   Date UTC ____________________

Références du constat préalable et du dépositaire ____________________

Signature institutionnelle hors dépôt ____________________

## Raccordement préparé après V139

[PR 421](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/421) · [CI API](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53101141766). Le serveur prépare la vérification Firebase Auth, de l’état du compte et d’App Check avant la lecture du mandat. Le lecteur restreint les identités à deux liens privés et relit uniquement les mandats concernés dans learningBeneficiaryAccess. Chaque document de recette doit être marqué NH-DO-01 et testOnly. Il doit concorder avec le titulaire, l’apprenant, le groupe, l’inscription, le bénéficiaire, le programme, la structure, la période, l’affectation, la leçon 1 et le mandat. Seuls les droits communs au périmètre privé et au mandat restent candidats au contrôle de l’affectation du formateur. Toute absence ou divergence entraîne un refus.

Le contrat de lecture proposé n’atteste pas l’existence de ces documents. Aucun compte ou mandat créé. Les alias TEST-F1, TEST-A1 et TEST-A2 restent fictifs. Le test local couvre notamment le retrait entre deux lectures et l’expiration. Avant décision, le dépositaire doit confirmer hors dépôt les liens privés déjà autorisés. Codex vérifiera en session sûre, sans journaliser de jetons, le compte actif, l’attestation de l’application attendue et l’accès croisé refusé. Le résultat AC-WEB-OK historique d’un apprenant ne vaut pas qualification de ces trois profils.

Le forfait et la marge de quotas sont à relever à la date de l’essai dans Workers & Pages. Les plafonds de la PR 419 ne comptent pas les appels internes à SQLite, les vérifications externes ou les sauvegardes. Au terme de la fenêtre, fermer la route et interdire les mutations, y compris après restauration. Ne jamais remplacer le namespace pour rouvrir un quota. Conserver la preuve de suppression logique séparément de celle de fin de récupérabilité du fournisseur. Une restauration ne peut réactiver une ancienne fenêtre.

## Préparation des consignes après V143
Pour modifier la consigne locale, la restaurer, modifier le texte et confirmer son remplacement chiffré. Toute tentative de remplacer un envoi en attente ou une révision concurrente est refusée. La révision reprend une durée locale de 24 heures. La transformation explicite de la dernière révision en commande conserve son nouvel identifiant lors d’une reprise. Elle a été testée avec un transport fictif. Aucun service distant n’est activé par cette évolution.

### Préparation V151 · copies et corrections
PR #432. Le panneau de remise conserve sur demande le seul texte dans IndexedDB chiffré, séparé de la commande d’envoi. L’origine, le titulaire, le rôle, le mandat, le devoir, son état et la consigne déterminent la sauvegarde lisible. Une restauration exige de recocher le consentement ou de saisir à nouveau la note. L’expiration à 24 h interdit la lecture. L’effacement physique au prochain accès au même contexte ne garantit pas une purge si le contexte disparaît. Prévoir une politique de nettoyage applicable aux appareils avant exploitation.
Chromium isolé, scripts/recette-nour151.cjs. Aucun envoi, mandat différent refusé, remplacement par révision. Les commandes de brouillon n’apparaissent que sur une remise ou une correction autorisée. NH-DO-01 reste fermé. Aucun visa de contenu.

### V154 · cycle de vie local
Au démarrage de session vérifiée sur staging, le nettoyage parcourt les brouillons V154 du titulaire dans son rôle. L’échéance de 24 h est vérifiée dans la transaction IndexedDB, y compris pour les anciennes révisions échues sous une révision encore valide. Une commande non acquittée ne porte pas le marqueur de brouillon. Aucun effacement automatique de ces commandes. La lecture reste refusée au-delà de 24 h. Les entrées antérieures non typées exigent le même contexte et la phrase locale pour distinguer un brouillon expiré d’un envoi. Une application fermée ne peut pas garantir la suppression physique à heure fixe. Décision de rétention des envois en attente toujours requise, aucune prolongation de lecture.
Contrôle Chromium scripts/recette-nour151.cjs --purge154 et régression du coffre de copies. NH-DO-01 fermé, leçons et questions sous visa toujours hors diffusion.

### R06 · calendrier des absences · PR 437
La consultation des cours manqués reprend sur la page interrompue si la même session, le même groupe et la même fiche sont encore ouverts dans les cinq minutes. Le calendrier partiel ne permet pas de programmer une séance. La reprise après interruption et le refus après changement de session sont couverts dans tests/reprise-calendrier.test.mjs. Aucun stockage supplémentaire des données pédagogiques ni activation du registre distant.

### Point V157
Le calendrier personnel de lib/espace.js vérifie le rôle à l’export. Le lecteur homework-mandates.js réserve les opérations aux formateurs et apprenants. Un rôle d’accompagnateur ne suffit pas à désigner un élève. Garder les copies, corrections et brouillons hors de toute projection de suivi Parrain ou Marraine. Aucune migration ou liaison distante.

### R06 · Calendrier sous mandat en recette privée
accompagnement157.mjs réutilise le résolveur des inscriptions et la politique de périmètre du service Learning. Il filtre les jours UTC proposés selon le mandat et un consentement de calendrier distinct. Aucun résultat pédagogique, identifiant ou travail personnel renvoyé. L’hôte de confiance doit encore fournir un instantané cohérent des liens approuvés, le consentement, une session attestée et un contrôle final de leur actualité. Aucun droit ajouté. Le calendrier personnel Web reste indépendant de cette préparation.

### Après V157 · recette privée e50fd63
source158.mjs relie le filtre à la lecture transactionnelle des affectations et de learningConsentProofs. Contrat de recette seulement. Objet calendar, bénéficiaire, groupe, mandat, révision, vérificateur indépendant et échéance doivent concorder. Le consentement à l’admission ne suffit pas. L’hôte fournit la liaison approuvée. La disponibilité de ces données sur une source autorisée reste à établir.
restitution158.mjs compose la passerelle existante avec une seconde vérification du compte, de l’attestation et des mandats avant de rendre la réponse. Refus sans données en cas de retrait. Ne pas déduire d’un refus tardif qu’une mutation a échoué. Vérifier le reçu avant reprise. Ce second contrôle impose de chiffrer le surcroît de lectures avant tout essai distant. NH-DO-01 fermé. Neuf leçons et 44 questions hors diffusion.

### Après V158 · lecture sous garde privée
depositaire159.mjs fournit à calendrierRecette la liaison individuelle de recette. L’hôte fournit un fichier privé et son empreinte de décision par deux entrées de confiance. Il doit confirmer la validité de la décision à chaque lecture. Refus sur remplacement, fichier partagé, mandat expiré ou identité différente. Le lecteur V158 vérifie toujours la preuve distincte de calendrier, la session et les affectations. Aucun fichier d’autorisation créé, aucune identité institutionnelle testée. NH-DO-01 suspendu, leçons et questions hors diffusion.

### Préparation privée V160
devoirs160.mjs alimente la passerelle de restitution à partir du lecteur local du dépositaire. La décision dédiée aux devoirs est distincte de celle du calendrier. Le lecteur vérifie la fenêtre d’essai, les deux périmètres fictifs et les permissions par rôle, retire les champs étrangers et relit la décision à chaque consultation des mandats. Aucun document réel d’approbation n’a été créé. Prévoir une fenêtre autorisée, les attestations, les sources de confiance et les preuves de quotas avant toute décision NH-DO-01. Le service reste hors routage.
V161 · Recette privée sortie161.test.mjs. Le calendrier est retenu si la session ou la révision du consentement change pendant la finalisation. Sources approuvées et attestations réelles à fournir avant qualification distante. NH-DO-01 fermé.
V162 · Calendrier privé. La source de garde doit inclure appointments, une proposition par journée UTC avec date, active, cancelled, assignment, group, enrollment et consentRevision. Absence de source ou ambiguïté bloquante. dates162.test.mjs sur données fictives uniquement.
V163 · Reprise des files de quiz et de travail privé via la synchronisation personnelle existante. Sans transfert de copie au formateur. Reste à obtenir mandats réels, attestations, gratuité et décision NH-DO-01.
