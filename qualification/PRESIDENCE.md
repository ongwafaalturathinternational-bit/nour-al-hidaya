# Dossier unique des interventions réservées

Aucune transmission de secret, de compte nominatif ou de pièce réelle dans le dépôt ou la discussion. Aucun nouvel essai physique demandé à ce stade.

| Réserve | Décision ou présence indispensable | Opérations que Codex peut mener séparément |
|---|---|---|
| R01 et R02 | Le dépositaire confirme les mandats de recette distincts et ouvre chaque session sur appareil de confiance. La Présidence statue avant activation institutionnelle sur le périmètre, la conservation et le contrôle indépendant. | Qualifier sur jeux fictifs la reprise, la révocation, les conflits, les reçus et l’accès aux pièces. |
| R03 | La Trésorerie mandate un professionnel pour le [dossier SYCEBNL](SYCEBNL.md). La Présidence conserve la décision de mise en service après avis. | Préparer les états comparatifs et documenter les écarts. Aucun choix de régime ni clôture. |
| R04 | Désigner le gardien du support et son suppléant. Autoriser séparément l’identité institutionnelle, la distribution et l’inscription Firebase. | Maintenir l’APK pilote non signé et les contrôles de mise à jour. |
| R05 | Témoin indépendant désigné le 31 décembre 2026, acceptation acquise. Recueillir son constat sur pièces. Gouvernance fournit les références des actes et mandats. Conserver les autorisations réelles suspendues. | Contrôler le dossier fictif et la preuve de purge avant toute répétition distante. |
| R06 et R07 | Hamza Sharīf Deen statue sur les neuf leçons et 44 questions. Les responsables confirment les délégations manquantes et les originaux adoptés. | Raccorder les circuits sous mandat et sans diffuser les contenus en attente. |

## Session sécurisée lorsque les profils fictifs sont disponibles

Depuis le [portail staging](https://wat-connect-staging.ongwafaalturathinternational.workers.dev/), le dépositaire ouvre une session distincte par responsabilité. Choisir « Vérifier App Check » puis « Vérifier mes lectures de recette ». Conserver seulement rôle fictif, version, résultat par registre et code de refus. Terminer la session. Ce diagnostic ne valide ni les écritures ni les mandats pédagogiques. Ne jamais attribuer un droit pour faire passer un test.

## Garde et continuité Android

Sur un poste dédié, hors ligne et hors environnement partagé, monter un support chiffré privé. Contrôler d’abord si une clé existe. Conserver deux copies chiffrées séparées et le secret séparément. Ne jamais remplacer la clé d’une application distribuée. Pour une première initialisation autorisée uniquement, le [script](signature-hors-ligne.sh) distingue initialiser-pilote et initialiser-institution. Chaque mode reçoit en second argument le chemin absolu du support. Saisir les secrets au terminal local uniquement.

Le mode certificat-pilote fournit l’empreinte publique à consigner indépendamment. Pour une mise à jour, utiliser la référence du certificat déjà installé. Dans un répertoire privé contenant l’APK, le mode pilote119 vérifie le paquet, demande cette empreinte et contrôle la signature avant remise. Comparer également le code installé à 1000771. Ne jamais désinstaller pour forcer une mise à jour. Ne pas signer le pilote avec la clé institutionnelle.

Pour Play Integrity, vérifier le nom de paquet de destination et l’empreinte SHA-256 du certificat de distribution effectif, la liaison Play au projet, le canal et la politique de reconnaissance du binaire. Préparer le fournisseur natif App Check avant les appels protégés. Une attestation Web dans la WebView ne démontre pas l’attestation Android. Ne publier aucune clé et ne modifier aucun réglage distant. La preuve finale exige une mise à jour conservant les données fictives sous la même identité.

## Décision R06 distincte du visa des leçons

Nour et la Présidence doivent désigner le registre des devoirs, le responsable du traitement et la durée de conservation. Définir le périmètre de chaque mandat d’attribution, lecture de la seule copie remise, correction et publication. Préciser le maintien de l’accès de l’auteur après retrait du formateur, les modalités de rectification, l’échelle d’évaluation et les indicateurs partageables. En attendant cette décision, aucune lecture des espaces personnels par les formateurs et aucune remise distante.

### Vérification préalable d’une mise à jour pilote

Après signature hors ligne uniquement, sur poste de confiance équipé de Node 24, aapt, apksigner et zipalign issus des outils Android, employer [le vérificateur](continuite-pilote.mjs) avec une copie contrôlée du dépôt Web (référence 162867b). L’outil compare les deux fichiers, sans accès au téléphone ni à la clé.

```
node continuite-pilote.mjs /chemin/source ancien-pilote-signe.apk nouveau-pilote-signe.apk EMPREINTE_PUBLIQUE_SHA256
```

Utiliser l’empreinte publique de référence conservée séparément. Si la version précédente signée n’est pas disponible, la continuité reste à établir. Ne pas substituer l’APK de recette V109 au pilote. Les contrôles ne prouvent ni la migration des données ni la reconnaissance Play Integrity.

### Décisions et effets attendus

- R01 • préciser pour chaque type de pièce, reçu, validation, observation et copie la durée, son point de départ, le dépositaire et le sort à échéance. Débloque le paramétrage de conservation et les tests de restitution limités au mandat.
- R02 • confirmer sous garde privée la liste des identités fictives distinctes, les périodes et dossiers. Débloque la qualification connectée du lecteur sous App Check. Une habilitation manquante nécessite une décision distincte.
- R03 • désigner le professionnel et confirmer le régime. Débloque la validation des correspondances, des reprises et des états, sans autoriser une clôture.
- R04 • désigner le dépositaire et le poste de confiance. Débloque la signature hors ligne du pilote puis la qualification de la mise à jour.
- R05 • confirmer l’hôte isolé admissible avec le témoin déjà désigné. Débloque le constat des paramètres externes et le contrôle des copies. L’essai reste suspendu tant que les preuves manquent.
- R06 • fixer la conservation des copies remises, les groupes de recette et les mandats de correction et de publication. Débloque la recette du registre pédagogique. Le visa des nouvelles leçons reste séparé.

- R05-T • 31/12/2026 • témoin indépendant désigné pour C8-TX-01, acceptation recueillie. Acte signé conservé hors dépôt. PV de constat en attente ; réserve non levée, aucune activation autorisée.

R06 · [Proposition de décision sur le Durable Object](ACTIVATION-NOUR.md). Pas de signature à ce stade, prérequis techniques et preuve de gratuité encore attendus.

### Retour de la Présidence après V137
Deux supports vérifiés par empreinte pour les archives V134–V136 et V137 selon la Présidence. Cette confirmation ne couvre pas les versions suivantes. Forfait Workers à vérifier sur le compte ONG avant toute activation. Voir [NH-DO-01](ACTIVATION-NOUR.md). Aucune création de jeton nécessaire.

## Décisions réservées après V139

| Réserve | Décision et pièce attendue | Opération débloquée et limite |
|---|---|---|
| R06 | Confirmer le forfait Workers Free et la marge par relevé daté masqué. Faire confirmer les deux groupes et trois profils par le dépositaire. | Vérification effective avant décision séparée NH-DO-01. Ni accès réel ni création de namespace sur ce seul relevé. |
| R06 pédagogique | Visa écrit de Hamza Sharīf Deen sur le corpus exact. | Diffusion des neuf leçons et 44 questions seulement après visa. |
| R05 | Valider l’hôte admissible et les actes de campagne. Le témoin déjà désigné signe son propre constat sur les preuves externes. | Recette fictive sous réserve de l’isolement, de la gratuité et de la purge de tous les canaux à 168 h maximum. Aucune transaction réelle. |
| R01–R02 | Approuver par matrice datée le périmètre des dossiers, l’accès aux originaux, les durées et la séparation des fonctions. | Qualification du stockage institutionnel après vérification technique. Pas de modification automatique des droits. |
| R03 | Mandater le professionnel et consigner son avis sur régime, imputations, annexes et fiscalité. | Relecture des états comparatifs. Clôture et facturation restent réservées. |
| R04 | Désigner le gardien de la clé et le poste de confiance par acte interne. | Signature hors Cloud puis contrôle des mises à jour sans partager la clé. |
| R07 | Faire viser les décisions et originaux soumis à signature par les responsables compétents. | Exécution des actes concernés dans le périmètre du mandat. |

Les contrôles techniques, développements et publications Web en staging restent à la charge de Codex. Aucun identifiant, secret ou document nominatif dans le dépôt.

### Conservation après V141
La confirmation sur deux supports couvre V134–V137. Pour V138–V141 puis V142–V144, le dépositaire peut comparer les empreintes du manifeste sur chaque support privé et consigner la date. Une présence sur GitHub ou dans le Cloud ne fait pas preuve de ces deux copies. Ne transmettre aucune clé.

### Décisions et preuves regroupées après V162

- R01/R02 · Approuver hôte, politique de rétention et périmètres séparés des trois fonctions. Fournir attestations de recette et mandats en vigueur par circuit privé avant essai interéquipements. La réponse ne lève pas le constat.
- R03 · Faire viser régime, imputations, annexes et traitement des écarts par un professionnel. Confirmer assujettissement, règles fiscales et procédure DGI avant toute homologation ou émission.
- R04 · Dépositaire hors Cloud, certificat public de référence et configuration native approuvés avant remise. Conserver charge-pilote162.py à côté du script de signature. Le contrôle du contenu ne remplace ni la signature ni Play Integrity.
- R05/R07 · Fournir preuves externes d’isolement, journaux et sauvegardes avec rétention maximale de sept jours, puis procès-verbal du témoin désigné. Les actes par lot et une décision distincte restent indispensables.
- R06 · Mandats, propositions et consentements approuvés, comptes de recette attestés, forfait et quotas gratuits confirmés, rétention et restauration avant décision NH-DO-01. Visa pédagogique séparé.
- Archives depuis V138 · Consigner la vérification des empreintes sur deux supports indépendants. Ne transmettre aucune clé.
V163 · Hors Cloud, consulter [la procédure pilote](PILOTE162.md) et [la remise au témoin](campagnes/TEMOIN.md). Empreintes des trousses au bilan V163. Les réserves de la section V162 restent distinctes de leur préparation documentaire.

### F07/F08 · Coordination générale
[Trousse, inventaire et modalités de récupération](../continuite/F07-F08/). La désignation est acquise. Les pièces externes et le PV restent sous garde privée. Aucun nouvel essai ni décision d’ouverture.
