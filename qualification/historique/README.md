# Décisions de reprise depuis novembre 2026

Source unique du classement initial, le fichier du cycle 13 `preuves/divergences.csv`. Son empreinte est conservée dans [source.sha256](source.sha256). Le [registre par PR](decisions.csv) reprend les 131 décisions, révisions et liens d’origine. Les catégories initiales se répartissent entre 91 recoupements fonctionnels, 32 remplacements, 6 éléments à conserver séparément et 2 récupérations ciblées. Un recoupement ne prouve pas la livraison intégrale de chaque ancienne PR.

| Situation | Décision et preuve |
| --- | --- |
| Intégré et déployé | Navigation clavier #33 reprise par #330 et contrôle serveur #92 par #331. Perte d’accusé Club #249 traitée par la relecture du dossier côté serveur. Diagnostic des décisions #226 dans les alertes de gouvernance. Rapprochement des justificatifs de campagne #363 et #365. Contrôle local des originaux inspiré de #253 publié par #366, réception 52628611867. |
| Remplacé ou redondant | Conserver le classement des 32 remplacements. Ne pas restaurer les anciens déploiements, caches ou parcours d’identité. Garder les six preuves et sauvegardes en dehors de l’application. |
| Reprise partielle | [V90 #369](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/369) reprend le contrôle des versions et des pièces de #188 et #191 pour les copies chiffrées. [Réception](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52668288069). [Procédure](PIECES.md). [V91 #370](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/370) reprend la consultation par référence de #194 sous mandat. [Réception V91](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52668921802). Aucun identifiant de PV officiel dans la réponse, donc aucune équivalence présumée avec la version locale. Les signatures et l’adoption officielle restent réservées. |
| Intégré au code, sans publication active | Le registre de distribution et le rapprochement terrain figurent dans workers/field-api/src. Ils ne sont pas activés par la publication du Web. Les anciennes PR #214, #218, #223 et #234 restent des références de fonctionnement. |
| Réserve technique ou institutionnelle | C8-TX-01 reste suspendu en attente du témoin et de la rétention vérifiable. Aucun droit supplémentaire sur les travaux privés Nour. Neuf leçons et 44 questions attendent un visa. Les originaux, signatures et archives institutionnelles ne sont pas transférés par le contrôle local. |

Les [réceptions successives](../REPRISE.md) relient les versions Web aux preuves de publication. Pour clore une ligne restante, renseigner le fichier ou le circuit reprenant le besoin, la PR de destination et le résultat de réception. Ne pas réimporter de branche cumulative. Un élément sous réserve ne devient pas déployable par sa seule présence dans le dépôt.

## V92 · Réceptions limitées au périmètre documenté

- #183 et #212 · [Rapprochement des reçus Nour](RECUS.md). Le test navigateur couvre la reprise à données constantes et la relecture paginée avec données fictives.
- #226 · Comparaison ciblée du correctif 75df339 avec les modules V50. Dans portal-firestore.mjs, la lecture distingue échéance, retrait et trace expurgée d’exécution. Dans meeting-firestore.mjs, l’écriture exige le responsable, les dates, l’original d’adoption, les preuves d’autorisation et la révision du PV. Les vérifications initiales ont été renforcées. Les deux empreintes correspondent à publication/v50.json. [Réception des modules V92](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52670209899). La présence du code de contrôle ne vaut ni exposition d’une route d’écriture ni autorisation d’exécution. Consultation des références par #370.

[V93 · Finance et files Nour](FINANCE93.md) distingue la consultation publiée, les protections historiques reçues, les tests conservés et les fonctions réservées aux émulateurs.

[V94 · Journal détaillé et reprise des deux files Nour](JOURNAL94.md) · réception documentée de #104 à #109.

[V95 · Premier état des quinze espaces, pièces de transfert et réserves #65 et #207](ESPACES95.md).
