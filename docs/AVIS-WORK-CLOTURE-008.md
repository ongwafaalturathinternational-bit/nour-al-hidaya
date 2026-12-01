# Avis fonctionnel Work — clôture Finance, lot 008

Avis documentaire sur #167, SHA `150de033846379cf176d905069452e5bdd3584bc`. Le workflow [Firestore 46547585206](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/46547585206) est terminé avec succès; 61 tests locaux déclarés. Le module décide sur l’état de contrôle fourni par le service appelant. #168 complète le modèle de transaction et de reçu, avec 63 tests locaux déclarés; raccordement Firestore et migration des mutations restent à établir. La suspension issue de #159 demeure applicable.

| Point | Preuve revue | Condition d’acceptation avant activation |
|---|---|---|
| Compte | Le module exige état ouvert rapproché, révision courante, aucun dossier en attente, solde nul à la date métier et aucun mouvement futur. | Tester sur source intégrée le refus pour chaque condition et la consultation de l’historique après refus. |
| Exercice | Le module exige une année antérieure à l’année de la date métier et construit un instantané à partir des totaux de contrôle. | Faire confirmer la règle de période, date métier et périmètre. Rapprocher la révision et les agrégats avec journal, balance, pièces et états requis. Les totaux du module ne prouvent pas à eux seuls les états réglementaires. |
| Double signature et contrôle indépendant | #167 ne porte pas l’identité des signataires ni l’avis du contrôleur. #168 précise le contrôle des droits à la transaction. | Lier les visas à la même version et à leurs pièces; distinguer préparation, contrôle, signatures et approbation institutionnelle. Obtenir le visa sur la politique des actes concernés et les mandats avant activation. |
| Révocation et concurrence | Révision contrôlée par #167; concurrence simulée et contrôle des droits avant accès au reçu décrits par #168. | Revalider le mandat effectif avant décision et avant accès au reçu. Une modification des écritures ou des pouvoirs après préparation bloque ou exige une nouvelle instruction. Prouver le raccordement à toutes les mutations pertinentes du registre. |
| Rejeu et preuve d’audit | #168 annonce un reçu et le rejet de l’identifiant réutilisé avec une demande divergente. | Après perte de réponse, reprendre la même opération sans seconde clôture; conserver références, état, révision, autorité, visas et horodatage. Exécuter aussi le cas de demande divergente et motif d’échec. |
| Rectification et retour arrière | Aucun circuit institutionnel de rectification attesté par #167. | Créer une demande distincte, conserver état initial et pièces, tracer le visa et l’édition rectifiée. Vérifier qu’un retour de version applicative conserve reçu et historique. |

### Cas à préparer avec Codex

- C08-01 : dossier rapproché, avis de contrôle, deux signatures sur la même révision, puis demande. Attendu : un reçu et possibilité d’approbation institutionnelle distincte.
- C08-02 : rejouer après interruption avec la même référence, puis rechercher le reçu après changement de rôle. Attendu : une seule opération et accès au reçu limité au rôle en vigueur.
- C08-03 : corriger une erreur après émission. Attendu : dossier rectificatif, avis et décision tracés, historique inchangé et version liée.
- C08-04 : comparer une édition d’essai à l’inventaire, au journal, à la balance et aux états; une pièce ou validation absente laisse le dossier en instruction.

Ces cas sont spécifiés, sans exécution distante. Pour les sept fiches du [lot 007](TRANSMISSION-WORK-007.md), cet avis complète uniquement la fiche clôture et ses dépendances avec habilitations, pièces et décisions. Les autres fiches conservent les critères de recette et les exigences transversales de vitrine, langues, accessibilité, notifications et inclusion. #151, #152, #153 et DS003-A restent ouverts dans la matrice.

### Pièces et décisions à réunir en privé

- Présidence et Secrétariat : PV, mandats en vigueur, compétence de l’organe et actes soumis à signature. Faire confirmer le circuit de clôture puis de rectification.
- Trésorerie : ressources par catégorie et exercice, conventions, registres historiques, relevés et rapprochements, inventaire, créances, dettes, pièces et date de coupure justifiée.
- Professionnel : avis sur régime, comptes applicables, écritures de reprise, rattachement des comptes aux états SN/SMT, et traitement des anomalies. Les montants déclarés restent distincts des soldes approuvés.
