# WAT Connect • Cycle 7 • 27 décembre 2026

## Reprise et versions

Base Git vérifiée #317, 7f596a67f840c553982d06c3172f4c21f48c9dad. Les cinq contrôles sont réussis. L'archive Web 17417849119 a pour SHA-256 dc853d3caad3f989de54392cf86c27a48853a5e3fc59cb5c85f8cfae816de45c. Les 317 noms de branches correspondent au relevé du 26. Cette comparaison ne démontre pas l'immuabilité de chaque tête. Aucune PR ultérieure identifiée avant ce lot. Les 88 fichiers du transfert ont été vérifiés contre leur manifeste Git. Les modules de réception, d'autorité de stockage et d'affichage modifiés ont été rapprochés du dépôt.

La console affiche Spark et la publication des règles du 14 décembre. Le portail lu le 27 affiche 05cc828d, V41. Le relevé Cloudflare du 26 donne V41 à 100 %, déploiement e841fbf1-8984-4259-af66-be6b2b4cd1be. Le trafic actuel reste à confirmer. V42 bf36650e-2c05-49e1-ab7d-70ed35fdbce1 existe déjà. Ne pas la recréer. Avant toute bascule, vérifier le bon compte, le Worker wat-connect-staging, le dernier déploiement, l'absence de version concurrente, les annotations Git et l'égalité du code serveur, des liaisons et des paramètres avec V41. Si divergence, préserver et demander arbitrage. Retour possible sur V41 f6cfc194-ab23-464f-8801-0e84b5ab22a2. Ne supprimer aucune version. V43 reste un candidat distinct.

## Campagnes

CAMP-01 est un exercice Python synthétique. Son bilan communiqué ne vaut pas recette du service. CAMP-02 a été reproduit sur le module Git initial ab93cfa08fd17b27a9e1b44f0107f9a496dfa01e. Les tests 03, 04 et 12 échouaient. Le correctif retenu concorde avec celui de Claude et du témoin. Gemini proposait les mêmes contrôles. Le titulaire du premier reçu est le seul autorisé à le rejouer, sous réserve de droits et de pièces toujours valides. Un reçu sans titulaire doit être examiné séparément. Aucun rattrapage automatique. Le contrôleur de la pièce ne reçoit pas les biens. Aucun nouveau mandat ne découle de cette règle.

Exécuter avec Node 24 depuis la racine du dépôt.

    node --test tests/campaign-*.test.mjs
    python scripts/test-prepare-mobile-review.py

Les transactions mémoire sont sérialisées. Les 14 scénarios, 4 compléments et 10 contrôles de registres passent localement. Les tests Firestore du dépôt vérifient en plus les deux refus avec l'émulateur. Le module scripts/check-campaign-sources.mjs travaille exclusivement sur des Map synthétiques. Il utilise les lecteurs métier du dépôt et signale les collections manquantes rencontrées, sans exposer les identifiants ni écrire. Un premier refus peut masquer une autre lacune. Le double de stockage du kit est exclu.

| Ressource | État et contrôle à obtenir |
|---|---|
| projects, programs, staffAccess | Collections présentes. Confirmer programme, rôle actif et scopes pour chaque acteur et projet. |
| projects/{projet}/campaignMandates/{uid} | Affectations non établies. Vérifier opération, dates UTC, acteur, rôle, programme, autorité, séance, révision et empreinte. |
| governanceMandates | Non visible à la racine. Exiger mandat direct contrôlé, non révoqué, sans récusation applicable. |
| governanceOriginalHeads, governanceOriginalVersions, governanceOriginalContentChecks | Non visibles. Contrôler la version courante et le visa d'un tiers. Les registres de dépôt ou les droits du portail ne les remplacent pas. |
| governanceOriginalWithdrawals | Non visible. Lire le retrait à chaque opération. Ne jamais créer un retrait fictif pour matérialiser une collection vide. |
| fieldApprovedPurchases, fieldBudgetReservations, fieldReceivingEvidence | Aucune preuve de disponibilité sur le staging. Exiger achat approuvé, réservation et bon vérifié concordants. |
| fieldReturnProofHeads, fieldReturnProofVersions, fieldReturnProofChecks, fieldReturnProofWithdrawals, fieldFinancialEvidence | Références privées et rattachement aux mouvements à qualifier séparément. |
| campaigns/{projet}/{receiving,returns,finance}/{référence}/{révision} | Aucun fournisseur privé validé. Lecture exacte de 1 octet à 10 Mio et empreinte identique. Aucun fichier public, aucune preuve de consentement Nour réutilisée. |
| fieldPurchaseReceipts, fieldReceiptDigests, fieldStockLots | Créés atomiquement par la première réception valide. Ne pas préremplir. |

## Essai distant proposé, non exécuté

Premier palier proposé sur un hôte éphémère isolé, sans accès aux comptes de l'ONG, avec émulateurs Auth et Firestore locaux à cet hôte, base jetable distincte, fournisseur privé en mémoire, horloge fixe et identités synthétiques. Deux clients indépendants via un canal privé. Aucun port public. Le connecteur privé réel est exclu de cet essai. Il impose wat-connect-staging et ne doit pas être redirigé vers une base partagée. Un essai sur infrastructure Firebase réelle nécessitera un environnement distinct, un adaptateur qualifié, App Check vérifié, une identité de service restreinte, une clé de reçu non exportable et un stockage privé. Aucun de ces accès ne doit être créé par le client.

Avant le lancement, autorisation distincte sur l'hôte, les droits éphémères, l'isolation et le coût additionnel nul. Si la gratuité n'est pas acquise, ne rien provisionner. Tester RAMADAN-TEST et TABASKI-TEST, deux opérateurs, un contrôleur et un tiers pour l'acte. Soumettre le même achat depuis deux clients, puis croiser les acteurs et les campagnes. Révoquer le mandat, retirer le bon et remplacer la révision entre lecture et validation. Attendre un seul lot et un seul reçu pour l'opération légitime, zéro mutation pour les refus. Contrôler le stock, le retour et la pièce financière sur les deux clients. Arrêter au premier écart, isoler les journaux anonymisés, détruire uniquement les fixtures et ressources jetables autorisées. Aucun retour arrière Web ne remplace l'annulation d'écritures.

## Interfaces et continuité Android

Le suivi Présidence ouvre les registres institutionnels confirmés et actualise sur demande les volumes Finance et Club selon les droits existants. Lecture serveur plafonnée à 51 lignes par registre, sans récupération automatique à l'ouverture. Une lecture incertaine n'affiche pas zéro. La clôture Finance et l'archivage définitif restent séparés. Nour propose la lecture de l'historique depuis un dossier habilité sans soumettre la présence. Maintenir la réserve sur le Samsung A12, le multi-appareil réel et le visa des neuf leçons.

Les anciens runs 49271870800 (#291) et 49589734562 (#299) ont réussi, sans archive encore listée. Reprise du canal hors signature et du paquet de consultation. Utiliser une copie propre, dépendances du dépôt déjà installées, JDK 21, Android SDK 36, Gradle et cache disponibles. Choisir un versionCode supérieur au dernier pilote signé et contrôler le certificat avant toute mise à jour.

    bash scripts/build-android-pilot.sh VERSION_CODE SHA_GIT
    python scripts/prepare-mobile-review.py ARCHIVE_WEB --revision SHA_GIT --sha256 SHA256_ARCHIVE --output consultation.zip

Le premier script vise un APK de pilote non signé. Le second produit une consultation Web sans accès Firebase. Aucun remplacement de l'application existante, aucune clé dans Git, aucun déploiement automatique de ces deux sorties. Le candidat reste reproductible avec Git, Python, Node et les outils Android, sans assistant propriétaire.
