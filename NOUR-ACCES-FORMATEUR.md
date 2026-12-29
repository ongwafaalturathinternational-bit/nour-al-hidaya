# Nour · Décision d’accès restant à établir

[Demande du programme](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/354#issuecomment-8185238462) · V80

Le formateur habilité consulte les présences et les séances autorisées du groupe. Le bilan ne prouve aucune remise. Le registre des mandats de staging dans `workers/learning-api/src/staging-bridge.js` ne fournit aucun droit de lecture ou de correction des devoirs. Les chemins `users/{uid}/learning` et `users/{uid}/progress` de `firestore.rules` réservent ces lectures à leur propriétaire. Un travail personnel de type `submission` ne constitue pas une remise au formateur.

## Décision proposée à la Présidence et à Nour

Désigner le registre pédagogique des devoirs attribués et autoriser explicitement la remise volontaire d’une version distincte à un groupe. Préciser qui peut consulter, corriger et restituer cette version, les indicateurs partageables et la durée de conservation. Exclure notes personnelles, brouillons et scores privés. Aucune habilitation n’est créée par cette proposition.

Le serveur devra vérifier à chaque opération l’identité, App Check, le mandat en vigueur, l’inscription active, le groupe et le devoir concerné. En cas de révocation, couper immédiatement la consultation. Afficher « Non remis » uniquement après réponse autorisée et complète du registre pour un devoir attribué. En attendant, le statut est inconnu.
