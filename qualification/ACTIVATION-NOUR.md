# Nour · décision réservée sur le registre des devoirs

**État au 1er janvier 2027. Aucune activation distante.** V137 publie le Web et conserve le serveur antérieur. La PR 416 contient la passerelle et la classe candidate sans migration, sans liaison, sans route montée. Le mode de démonstration V136 est préservé.

## Preuves disponibles

- [Sources 416](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/416), [CI API](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53073107068), [publication Web](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/53074331408).
- Miniflare 4.20251011.1 et workerd, SQLite local. Contrôles de périmètre, rejeu d’une remise, identité fictive, refus d’attestation et de mandat révoqué. [Interface](interface-nour137.mjs) du paquet dans quatre contextes Chromium, correction privée avant publication, restitution sur une seconde session et exclusion de l’autre groupe. Les attestations et comptes réels restent à qualifier. Les tests CI Node et le test navigateur local sont distincts.
- Pour reproduire uniquement après changement, depuis les sources 2500338, exécuter une copie du script avec Node 24, Miniflare et Playwright disponibles dans son chemin de modules, variable WAT_MODULE pointant vers lib/wat-nour-write-receipt.mjs extrait du paquet vérifié. Chromium local, réseau intercepté.

## Avant toute autorisation

1. Confirmer sur le compte de l’ONG le forfait **Workers Free** sans bascule payante. La valeur de configuration « standard » ne prouve pas le forfait. Joindre le constat daté du plan et des quotas disponibles. [Tarification Cloudflare](https://developers.cloudflare.com/durable-objects/platform/pricing/). Utiliser uniquement une classe SQLite sur Free avec arrêt aux limites et sans mise à niveau. Fixer nombre d’essais, plafonds de requêtes, volumes et durée. Si coût nul non démontré, arrêt.
2. Fournir par canal privé un lecteur serveur de mandats agréés, en lecture seule. Résoudre à chaque opération identité Firebase vérifiée, révocation, App Check, inscription, groupe, leçon visée, enseignant, dates et actions permises. Restreindre le registre à des profils fictifs distincts. Aucune confiance dans un en-tête d’essai. Refuser toute incohérence ou indisponibilité. Vérifier la révocation en cours de session.
3. Fixer les délais pour copies, corrections, reçus et sauvegardes, y compris restauration à un instant antérieur. Documenter la suppression et ses limites. Aucun brouillon privé, aucun envoi automatique. La reprise actuelle garde une commande incertaine en mémoire pendant la session. Le client historique de stockage en clair reste hors interface. Avant reprise après fermeture, intégrer un stockage chiffré lié au titulaire et qualifier sa purge.
4. Préparer un environnement de recette sans liaison production. Vérifier la limite de taille avant lecture HTTP, le refus des mutations sans mandat, la séparation et le bornage des listes, la conservation minimale des reçus et l’absence de journaux contenant des données de copie. Tester la route de bout en bout avec le lecteur approuvé avant exposition. Conserver les neuf leçons en attente et les 44 questions hors diffusion.
5. Après décision seulement, créer le namespace de recette SQLite dédié, vérifier le routage privé et ouvrir l’accès aux seuls comptes autorisés. En cas de réserve, couper les envois, retirer la route puis revenir à la version Web et serveur immédiatement antérieure. Préserver les reçus pour rapprochement avant toute suppression. Le retour de version ne supprime pas les données du namespace.

## Texte proposé, non signé

J’autorise uniquement une recette temporaire du service de devoirs Nour sur wat-connect-staging, pour les identités fictives, groupes et durées consignés en annexe approuvée. Cette autorisation prend effet après preuve de gratuité, fixation des limites, vérification des mandats et de l’attestation, plan de conservation et procédure de retour validés. Elle couvre la création du seul Durable Object SQLite de recette et les essais d’attribution, remise volontaire, correction, publication individuelle et reprise. Toute incertitude sur les accès, la confidentialité, les coûts ou les copies suspend l’essai. Aucun compte réel, habilitation nouvelle, opération en production, activation de facturation ou diffusion de contenu sans visa n’est autorisé.

Décision, périmètre, dates, références des preuves et visa à renseigner hors dépôt par la Présidence.
