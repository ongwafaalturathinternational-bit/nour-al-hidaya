# Transmission Work — lot 010

Inspection statique au SHA `1e919559a736ac6f18ca225d261e7800052ef149`. Les éléments repérés sont des surfaces applicatives. Une fonction non repérée dans les fichiers consultés reste à vérifier dans le dépôt et en recette.

| Domaine | État documentaire ou technique | Complément à implémenter ou à prouver · Critère d’acceptation |
|---|---|---|
| Présidence, Secrétariat, administration | Portail institutionnel repéré; dossier de mandat et boîte de courrier non attestés. | P1 · Rattacher chaque action réservée à un mandat vérifié et un dossier. Après expiration, la demande reste traçable et l’approbation est refusée. |
| GED, réunions et décisions | Agenda partiellement documenté; émission GED/PV et chaîne de décisions non attestées. | P1 · Rattacher courrier, convocation, PV, décision, pièces et version. Toute modification après visa déclenche une nouvelle validation. L’accès à la pièce est contrôlé séparément du lien. |
| RH et Club Khuddam | Registre des bénévoles et candidatures repérés dans club-khuddam.html. RH et délégations non vérifiées. | P1 · Séparer statut de volontaire, affectation et mandat. Révoquer les actions après le terme sans perdre les heures passées. Consigner le périmètre et le résultat. |
| Nour Al-Hidaya | Entrées inscription, compte et accompagnement repérées. Recette de reprise et admission assistée ouverte. | P1 · Agent fictif inscrit une personne sans courriel ni appareil, coupe le réseau puis reprend la même saisie. Un dossier confirmé, aucune duplication et aucun brouillon visible au compte suivant. |
| Programmes, projets, activités et présences | Répertoires et fiches observés dans programmes.html, projets.html et activites.html. | P1 · Sur un programme fictif, traverser projet, activité, volontaire et présence; vérifier identifiants et totaux sans double saisie après reconnexion. |
| Action sociale et santé | Aucun dossier individuel de santé ni circuit complet d’aide attesté dans les pages contrôlées. | P1 · Cloisonner données sensibles et exécution logistique. L’agent habilité consulte le dossier; le magasin voit la quantité à remettre; le public reçoit un agrégat. |
| Ramadan et Tabaski | Les registres génériques de programmes, projets et activités offrent un point d’entrée; modèle campagne-distribution non attesté. | P2 · Relier campagne, autorisation, lot, bénéficiaire, remise et rapport. Une remise de deux unités sur dix laisse huit unités, avec pièce. |
| Patrimoine, stocks et logistique | État d’un inventaire et journal des mouvements non attestés. | P2 · Réception indépendante d’un bien, transfert et inventaire. Une sortie validée garde l’affectation, la preuve d’origine et le solde du lot. |
| Communication, vitrine, notifications | Vitrine et portes d’entrée observées dans index.html; workflow de publication et transport des rappels non vérifiés. | P2 · Publier une version visée sur environnement fictif et annuler un rappel. Prouver état et audience sans exposer de pièce. |
| Trilinguisme, accessibilité, inclusion | Interfaces existantes. Couverture intégrale et accessibilité non attestées. | P1 · Exécuter les mêmes parcours FR, EN et AR RTL au clavier et au lecteur d’écran. Vérifier assistance sans smartphone, statut de reprise et compréhension des erreurs. |

Ordre : habilitations et preuve des décisions, puis dossiers et affectations, puis terrain et stock, puis synthèses et publication. Les exigences de protection et d’accessibilité font partie de chaque tranche.

## Clôture Finance #168 → #169

#169 annonce l’adaptateur Firestore de recette et une transaction commune au contrôle de révision, au registre, au reçu et à l’audit. Les tests locaux de la PR et ses cas annoncés sur émulateur constituent des preuves techniques à rattacher à leur SHA. Restent à prouver la migration de toutes les mutations affectant la clôture, les visas institutionnels et la recette des cas C08-01 à C08-04. Le chemin de clôture directe reste suspendu. #151, #152, #153 et DS003-A restent ouverts. Aucun scénario métier n’a été exécuté par Work sur le candidat.
