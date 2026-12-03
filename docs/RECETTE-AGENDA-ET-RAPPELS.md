# Agenda et rappels WAT — procédure et recette
24 novembre 2026 · Brouillon fonctionnel · Secrétariat et responsables d’activité

S’appuie sur ARCHITECTURE-NOTIFICATIONS-UNIFIEES.md. État vérifié dans le code de #42 : aucun agenda institutionnel opérationnel ni émission de rappels dans ce lot. La procédure ci-dessous prépare une recette sur données fictives.

## Cycle d’une réunion ou activité
1. Le Secrétariat prépare un événement référencé. Champs : objet, organisateur, date et heure de début/fin, fuseau (Africa/Porto-Novo), audience habilitée, lieu ou lien, état et référence de convocation.
2. Après visa de l’organisateur habilité, publier l’événement puis rendre disponible l’ajout au calendrier individuel. Séparer la convocation officielle et le rappel facultatif.
3. En cas de report ou d’annulation, conserver la référence et incrémenter la révision. Une importation manuelle doit indiquer à l’utilisateur comment retirer l’ancienne occurrence si son calendrier ne la rapproche pas.
4. Le rappel n’est programmé que pour les profils encore autorisés et ayant choisi le canal. Réévaluer ces conditions à l’envoi. Les notifications visibles sur écran verrouillé utilisent un libellé générique, sans coordonnées de bénéficiaire ni détail confidentiel.
5. Après la réunion, associer le PV ou le compte rendu selon les droits de consultation et inscrire les décisions au registre.

## Cas de recette

| Cas | Données fictives | Preuve attendue |
|---|---|---|
| Fuseau | 10 h à Porto-Novo, relecture en UTC | L’agenda montre la même échéance absolue, 09 h UTC |
| Mise à jour | Réunion décalée de 30 min | Même référence d’événement, nouvelle révision, aucun rappel de l’ancienne heure |
| Annulation | Réunion annulée avant le rappel | Annulation visible, rappel supprimé, motif consultable par le rôle habilité |
| Droits | Un membre invité et un compte extérieur | Événement visible pour l’invité, contenu privé inaccessible à l’autre compte |
| Consentement | Révoquer le canal après programmation | Aucun envoi sur le canal révoqué |
| Réexécution | Rejouer deux fois le même traitement | Un seul rappel pour une référence, une révision, un destinataire et un canal |
| Hors connexion | Appareil hors ligne au moment du rappel | Événement consultable par les mécanismes autorisés et état du rappel distinct d’une preuve de remise |
| Android | Importer une invitation générique sur le téléphone de recette | Heure, durée et référence correctes ; aucun détail confidentiel exporté |

Premier lot code envisageable : modèle d’événement et export iCalendar local pour les événements habilités, avec données fictives. L’activation des envois nécessite un environnement staging configuré, des appareils et comptes de recette autorisés et la vérification des limites du service. Aucun envoi ni dépense fait dans ce lot.

## Recette du téléchargement iCalendar en staging

La configuration `wrangler.agenda.staging.json` cible le Worker Agenda dédié. Elle désactive l’export et les URL publiques par défaut. Utiliser une adresse de staging approuvée pour la recette distante.

Le jeu [agenda-staging.json](../tests/fixtures/agenda-staging.json) fournit les champs Firestore typés du scénario. Sur une instance autorisée, remplacer les deux identifiants de profils et l’identifiant dans l’audience par les UID des comptes fictifs correspondants.

1. Vérifier le paquet avec `npx wrangler@4 deploy --dry-run --config wrangler.agenda.staging.json`. Le contrôle local se lance aussi avec `node --test tests/wat-calendar.test.mjs`.
2. Sur l’instance de recette uniquement, associer le compte de service du projet `wat-connect-staging` disposant des droits de lecture Firestore et de consultation Firebase Auth nécessaires. Fournir `FIREBASE_CLIENT_EMAIL` et `FIREBASE_PRIVATE_KEY` via les secrets de l’environnement. Activer `WAT_ENABLE_AGENDA_EXPORT` après configuration de l’adresse approuvée.
3. Créer des profils et événements fictifs dans `agendaRecipients` et `agendaEvents`. Utiliser un compte invité vérifié et actif, et un compte vérifié extérieur à l’audience. Pour le cas de révocation, utiliser une session distincte d’un compte fictif.
4. Appeler `GET /api/agenda/{id}/calendar.ics` avec le jeton Firebase du compte de recette dans l’en-tête d’autorisation. Attendre un fichier iCalendar générique pour l’invité, une réponse 404 vide pour le compte hors audience et une réponse 401 vide pour la session révoquée. Vérifier `Cache-Control: private, no-store`.
5. Consigner le SHA, les statuts HTTP, la date et les écarts. Exclure les jetons et la clé privée du rapport. La vérification de l’import sur Android physique fait l’objet d’une recette distincte.

## Rapprochement des accusés après une interruption

Le traitement serveur peut réconcilier une réservation ou un résultat incertain avec l’accusé du transport. Il relit uniquement la tentative correspondant à la clé de déduplication existante. Une réponse absente, incertaine ou associée à une autre tentative conserve l’état du reçu. Une acceptation déjà confirmée reste confirmée lorsqu’une autre écriture signale une perte de réponse.

Le rapprochement ne déclenche aucun nouvel envoi, y compris après annulation de la séance ou retrait du consentement. Il confirme uniquement l’acceptation du rappel par le transport pour une tentative antérieure. La recette sur émulateur utilise un transport simulé et ne valide pas la notification sur appareil.

## Téléchargement du calendrier dans le navigateur de recette

Avec les dépendances de test installées, démarrer les émulateurs locaux depuis la racine.

```sh
npx firebase emulators:exec --only firestore,auth --project demo-wat-connect "node scripts/agenda-calendar-recipe.mjs"
```

Ouvrir l’adresse locale affichée. Le compte invité peut télécharger le fichier wat-agenda.ics. L’événement fictif commence à 10 h à Porto-Novo, soit 09 h UTC. Le fichier contient une référence stable et une révision, avec un titre générique. Le profil extérieur doit obtenir un refus sans raison nominative.

Le client empêche l’enregistrement d’une réponse arrivée après un changement de session. Le banc de recette n’est pas intégré au paquet distribué. Le téléchargement ne valide pas l’import dans une application de calendrier sur Samsung A12.
