# C8-TX-01 • Dossier de décision du cycle 13

**28 décembre 2026 • Essai local concluant. Aucun lancement distant.** L’autorisation permanente du cycle 12 couvre les essais fictifs isolés dont les prérequis sont vérifiés. La procédure ci-dessous reprend le texte de cadrage antérieur. La limite d’un essai vise le créneau distant. Aucune signature ne se déduit du contrôle logiciel.

[Procès-verbal anonymisé](PV.md) · [Empreintes de référence](references.sha256) · [Intégrité documentaire](SHA256SUMS)

## Conditions opérationnelles actuelles

Le contrôle technique indépendant est terminé pour le laboratoire local. Avant toute exécution distante, consigner le responsable, le témoin distinct, le créneau UTC et le numéro du job. Le témoin doit examiner le PV puis vérifier le nettoyage. Le contrôle REST automatique ne tient pas lieu de visa humain.

Le [test à vide](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52160637288) concerne une autre image. Pour le distant, exiger les mêmes empreintes de programme, émulateurs et image que dans le PV, le contrôle de gratuité et la preuve de rétention avant de charger les données. Suspendre le lancement en cas de doute. Ne modifier ni la politique du dépôt ni les autorisations institutionnelles.

### Rétention

* Dans le laboratoire, journaux bruts uniquement en mémoire vive pendant l’essai. Aucun transfert, aucune sortie d’émulateur dans les journaux Actions. Destruction au retrait du conteneur.
* À distance, inclure les journaux automatiques de la plateforme dans la vérification. Exiger une politique effective au plus égale à sept jours ou une suppression vérifiable avant cette échéance, y compris pour les copies. Si ce point reste invérifiable, rester en local. À la clôture, inscrire la date limite UTC de début + 168 h, le responsable et la preuve de purge. Un délai configuré pour les artefacts seuls est insuffisant.
* Ne conserver durablement que la décision, les empreintes et le bilan agrégé sans trace par session. Les archives antérieures restent intactes. La présente vérification ne certifie pas leur purge.

## Périmètre proposé pour l’essai distant


J’autorise, après validation de toutes les conditions ci-dessous, une seule exécution distante du scénario C8-TX-01 pendant au plus 60 minutes, nettoyage inclus, à 0 FCFA. L’autorisation expire au premier arrêt ou à la fin du créneau. Elle couvre uniquement la création et la destruction des identités, des données et des fichiers fictifs de cet essai. Une répétition distante, un incident ou une modification de périmètre exige une nouvelle décision.

Je désigne comme hôte logique c8-tx-01 un conteneur jetable sur une machine neuve GitHub Actions Linux x64 standard de ce dépôt public, opérée par GitHub. Relever avant démarrage l’ID du job et l’empreinte exacte de l’image. [Tarif GitHub](https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/content/billing/concepts/product-billing/github-actions.md). Confirmer la gratuité de l’exécuteur standard pour dépôt public à la date de l’essai. Aucune option payante, conservation facturée, modification de facturation ou sortie vers un service métier. Suspendre en cas de doute. L’agent GitHub extérieur reste connecté. Si la machine entière doit être sans réseau, refuser ce dispositif.

J’exige un préchargement contrôlé des outils et du code avant toute donnée synthétique. Exécuter sans réseau externe, sans secret ni jeton GitHub ou Firebase, sans accès au dépôt de travail, sans montage hôte, sans port publié, avec utilisateur non privilégié, capacités supprimées, système en lecture seule et espace temporaire en mémoire. Contrôler lo seule, aucune route externe, aucune donnée initiale et la disponibilité des deux émulateurs officiels sur 127.0.0.1, ports 9099 Auth et 8080 Firestore. Projet exclusivement demo-c8-tx-01. Le libellé wat-connect-staging n’est qu’une constante de compatibilité interne. Aucun accès au projet distant, à un Worker, à un lecteur de pièces réel ou à la production. Aucun changement de règle, habilitation, activation, donnée réelle ou installation Android.

J’autorise les seules simulations Ramadan RAMADAN-TEST et Tabaski TABASKI-TEST, deux achats fictifs ACHAT-1 et ACHAT-T, révision 1, deux réservations de 1 200 XOF fictifs sans mouvement financier et deux lots de douze unités. L’horloge métier est fixée au 21 décembre 2026 à 08 h UTC. Le délai d’arrêt relève du temps réel. Les deux réceptionnaires ont des périmètres disjoints. Le déposant, l’approbateur, le contrôleur et le vérificateur des actes sont distincts. Les bons et actes sont synthétiques en mémoire. La transmission Gouvernance [318, commentaire 8121714697](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/318#issuecomment-8121714697) maintient 030 Ramadan et 029 Tabaski au stade de propositions. Sept avis favorables et quatre réserves ne valent ni visa définitif ni autorisation de retrait, clôture ou utilisation de pièces Nour.

Je demande le refus anonyme et de tout titulaire choisi dans la commande. Vérifier par campagne deux sessions avec identité déduite du jeton Auth, création concurrente et rejeu, relecture concordante, un reçu, une empreinte réservée et un lot. Sur copies négatives jetables, tester les croisements d’acteur, projet et achat, le conflit d’un autre titulaire habilité, la révocation, le retrait et la modification de révision du bon ainsi que l’altération des octets entre contrôles. Refuser toute mutation métier imputable à une commande rejetée. Exclure distribution, retour, rapprochement, notification et paiement.

À tout écart, dépassement, perte d’émulateur, doute d’identité ou gratuité incertaine, interrompre les clients et détruire uniquement le conteneur, ses sessions et ses données temporaires. Ne jamais purger une base partagée. Le témoin vérifie l’arrêt et l’absence de résidu. Conserver au maximum sept jours un journal anonymisé limité aux horaires, versions, empreintes, compteurs et motifs de refus. Ne publier aucune donnée de connexion ni pièce, même fictive. Si la rétention maximale ne peut être assurée, ne pas démarrer.

