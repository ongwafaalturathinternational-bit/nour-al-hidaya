# WAT Connect • Parcours de recette de la Présidence

**Staging uniquement · 0 FCFA · aucun dossier réel.** Prévoir un dépositaire des comptes fictifs, un Samsung A12 dédié, un navigateur PC isolé et deux comptes apprenants fictifs distincts. Sur un PC emprunté, utiliser le mode invité sans synchronisation du navigateur, sans extension et sans enregistrement de mot de passe. Si le poste est administré par un tiers ou sa sécurité incertaine, réserver le PC aux essais fictifs non sensibles. Ouvrir toute session privilégiée sur un appareil de confiance.

## 1. Ouvrir la session et vérifier les droits

**Avant la connexion.** Le mandat documenté devait expirer le **21 décembre 2026 à 03 h 57 min 41 s UTC**. Faire confirmer sa validité actuelle, le groupe et la période dans le registre habilité. Il faut un compte actif avec courriel vérifié et les droits learning.enrollments.read, learning.sessions.manage et learning.attendance.manage dans les droits du personnel et l’affectation pertinente. Une attestation réussie ne prolonge pas un mandat. Aucun élargissement automatique. [Source de recette](../NOUR-OPERATIONS-RECETTE-02.md).

1. Le dépositaire ouvre [WAT Connect — connexion](https://wat-connect-staging.ongwafaalturathinternational.workers.dev/#connexion) dans le navigateur. Vérifier le nom du site et le cadenas. Ne jamais saisir de secret dans cette discussion, sur GitHub ou dans un compte rendu. En cas de problème de certificat, arrêter.
2. Utiliser les identifiants déjà confiés au dépositaire. Les références documentées sont **nour-recette-20261218-02@example.invalid** pour l’agent et **nour-recette-20261218-01@example.invalid** pour le vérificateur. Aucun des deux n’est présumé Formateur. Ces adresses fictives ne reçoivent pas de courriel. Ne pas lancer de réinitialisation. Si la session est inaccessible, faire vérifier le compte par son dépositaire.
3. Ouvrir le menu latéral et choisir **Vérifier App Check**. Attendre **App Check Web confirmé**. Si refusé ou indisponible, relever seulement le statut. Ne pas désactiver la protection ni utiliser de jeton de débogage.
4. Sur les deux comptes documentés seulement, choisir **Tester le groupe fictif en lecture**. Ce contrôle ne crée rien. Il vérifie séparément le registre et les séances. Pour les présences, le droit affiché doit encore être vérifié sur un inscrit actif.
5. Dans [Admissions Nour](https://wat-connect-staging.ongwafaalturathinternational.workers.dev/nour-admissions), consulter **NOUR-REC-20261218-01-GROUPE**. Ouvrir une ligne active, puis **Présences et cours**, **Revoir la séance** et le retour à la ligne. Aucun accès aux travaux privés ni aux dossiers en attente par ce parcours. Avec un second groupe de test déjà autorisé, changer de groupe et contrôler la disparition du premier dossier. À défaut, marquer cette étape non testée. Se déconnecter avant la contre-épreuve du compte 01 et vérifier que les fonctions non accordées sont absentes ou refusées.

## 2. Obtenir l’APK et ouvrir le Samsung A12

Le paquet Android de recette est **V60, version 60001**, identifiant org.wafaalturath.watconnect.staging.pilote.essai60. Il est signé pour les essais. Le pilote institutionnel non signé ne doit pas être installé.

1. Utiliser le fichier WAT-V60-recette.apk remis directement ou le [téléchargement durable chiffré](https://raw.githubusercontent.com/ongwafaalturathinternational-bit/nour-al-hidaya/e34f77d6ad2f99a6a4a2384fdd4dc34316bb9b70/WAT-V60-recette.apk.gpg). Pour le second, le dépositaire utilise GnuPG **sur sa machine de confiance uniquement** avec la phrase de restauration des sauvegardes V44. Ne jamais la saisir sur le PC partagé. Commande locale avec invite protégée.

       gpg --output WAT-V60-recette.apk --decrypt WAT-V60-recette.apk.gpg

2. Contrôler le fichier déchiffré. Sous Windows, dans son dossier, exécuter cette commande.

       Get-FileHash .\WAT-V60-recette.apk -Algorithm SHA256

   Empreinte attendue **656e6d631647d46765f2bb6a10d5c97c8b7492a82705cf1b62e2e2acfa943db2**. Arrêter en cas de différence. Certificat de recette SHA-256 **2ba079dce52e1bd4c71d4bb50755e009fd02314a6573223490c416e3bc937514**.
3. Copier uniquement l’APK sur le Samsung par câble USB. Activer le mode avion, couper le Wi-Fi. Si cette version est déjà installée, ne pas désinstaller ni écraser. Sinon, ouvrir **Mes fichiers**, sélectionner l’APK vérifié et installer. Si Android l’exige et que le dépositaire est autorisé, limiter la permission d’installation à cette source puis la retirer immédiatement. Ne pas désactiver Play Protect. En cas d’alerte, arrêter.
4. Ouvrir et vérifier le démarrage hors connexion. L’authentification initiale exige le réseau. Le contrôle App Check Web se fait séparément dans Chrome. L’ouverture de l’APK ne prouve pas Play Integrity.

## 3. Tester les deux sens sans écrasement

- **A12 vers PC.** Reconnecter et ouvrir le même compte apprenant fictif sur les deux appareils. Dans Devoirs, remettre le téléphone hors connexion, écrire un travail personnel fictif A, enregistrer et vérifier l’attente. Fermer et rouvrir sans effacer les données, vérifier la conservation. Reconnecter. Sur PC, actualiser les travaux et retrouver A.
- **PC vers A12.** Créer une version B sur le PC puis actualiser sur le téléphone. Les deux versions doivent subsister. Changer de compte fictif après synchronisation. A et B doivent rester invisibles. Ne pas transformer un compte agent en apprenant.
- **GED automatique sur les deux navigateurs Web**, sur deux appareils de confiance avec le même compte administratif fictif, le même rôle et une seule autorité valable pour governance.correspondence.read et governance.correspondence.draft. Dans Rédaction, sélectionner un modèle et ouvrir Copie chiffrée et reprise. Utiliser une phrase de test distincte du mot de passe, au moins douze caractères. Cocher la synchronisation et enregistrer le premier brouillon fictif en GED. Si une version existe déjà, ne jamais la remplacer sans vérifier son caractère fictif. Sur le deuxième navigateur, cocher et reprendre depuis la GED avec la même phrase. Modifier A, attendre la nouvelle révision, revenir sur la fenêtre B. Répéter dans l’autre sens. Un retour au premier plan ou la reconnexion déclenche la lecture. Fermer l’éditeur arrête le mode automatique. En conflit, exporter sa version chiffrée avant relecture. Une sauvegarde locale reste nécessaire avant fermeture hors ligne.
- **Transfert chiffré avec l’APK V60.** Enregistrer deux copies locales fictives avec la même phrase, exporter les copies et choisir un dossier local. Importer le fichier sur l’autre appareil dans des emplacements libres. Rejouer l’import, vérifier l’absence de doublons et rechercher par référence. Ne pas transmettre la phrase avec le fichier. Aucun partage entre rôles ni envoi de pièce réelle.
- **Fin.** Fermer les sessions, contrôler la disparition des données à l’écran et fermer le profil invité. Ne pas supprimer de documents de l’ONG. Rendre uniquement le bilan suivant, sans capture nominative, mot de passe, jeton ou code.

| Contrôle | Résultat à cocher ou motif bref |
|---|---|
| App Check Web · registre · séances · historique | … |
| Second groupe · second compte | … |
| Installation · démarrage hors ligne · saisie conservée | … |
| A12 vers PC · PC vers A12 | … |
| GED · conflit · export · import | … |

## 4. Garde institutionnelle et qualification Android

La Présidence peut assurer provisoirement la garde par décision datée, avec dépositaire, suppléant, durée, usages autorisés et registre de sortie. Ne jamais créer, restaurer ou utiliser la clé sur le PC partagé, dans le Cloud, en CI ou dans une discussion. En l’absence d’un poste de confiance hors ligne et de deux supports chiffrés existants, reporter la création sans frais.

1. Vérifier d’abord l’absence de clé antérieure pour chaque paquet. Une mise à jour doit conserver la chaîne de signature existante. Le [script préparé](signature-hors-ligne.sh) est destiné à Bash sur machine isolée, avec JDK et outils Android déjà disponibles. Il ne doit recevoir aucun secret en argument. Faire relire le script localement. La création reste à la main du dépositaire.
2. Pour le pilote, utiliser le mode **initialiser-pilote** puis **certificat-pilote**, chacun suivi du chemin absolu du support chiffré. Pour la future identité permanente distincte, réserver **initialiser-institution** et **certificat-institution** à la décision institutionnelle. Employer des phrases fortes et distinctes, saisies dans les invites locales. Conserver deux copies chiffrées vérifiées dans des lieux séparés, les moyens d’ouverture séparément. Contrôler la restauration sur le second support hors ligne. Inscrire uniquement les empreintes publiques et le procès-verbal de remise.
3. Le mode **pilote60** contrôle l’empreinte, le paquet et l’alignement du pilote non signé avant signature avec la clé du pilote uniquement. Comparer le certificat obtenu au certificat inscrit. Aucun mode de publication ou de signature de production. En cas de perte ou de divergence, suspendre la diffusion.
4. Dans Firebase staging, faire vérifier par le responsable habilité l’application exacte **org.wafaalturath.watconnect.staging.pilote**, le certificat de distribution SHA-256 et, selon les fournisseurs, SHA-1. La variante .essai60 possède sa propre identité. La clé de test ne constitue pas le certificat institutionnel. Si Play App Signing est utilisé, distinguer certificat de distribution et clé d’importation.
5. Pour Play Integrity, vérifier le rattachement du projet existant, le fournisseur App Check Android natif, le mode de distribution et les verdicts attendus. Le client Capacitor actuel utilise le parcours Web. L’intégration native et le test sur appareil certifié restent à qualifier avant enforcement. Ne pas présumer qu’un APK installé par câble bénéficie des verdicts Play. Aucune inscription payante, aucun ajout de certificat ni changement de règle par ce guide.

## 5. Témoin et journaux C8-TX-01

[Mission et PV vierge](TEMOIN.md) · [Transmission à Gouvernance](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/318#issuecomment-8156577851). Désigner une personne indépendante et consigner sa mission en privé. Le responsable GitHub déjà habilité contrôle la politique effective des journaux et copies avec [le contrôle en lecture seule](controle-retention.sh) ou dans les paramètres Actions du dépôt et de l’organisation. Relever la valeur, la date UTC, la portée et les copies couvertes. Une valeur inconnue, supérieure à sept jours sans suppression démontrable ou limitée aux artefacts suspend l’essai. Faire confirmer le coût nul et l’isolement décrits dans la fiche. Ce parcours ne lance aucun essai.
