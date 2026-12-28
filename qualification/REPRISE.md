# V66 · Connexion Nour

[PR 347](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/347) · 04b9f3c1c800f140771eee4352c5a9e3fe6f0a5d · paquet 18087108481 · SHA-256 b09d0e2121a8120ff1e174de865a04752e78ab9bf33fdd734d8f0fead1507ebb.

A12 V63 · acquis hors connexion conservés. Le message signalé pour les deux connexions suit une session Firebase avec adresse marquée vérifiée et une lecture de users/{uid} renvoyant un profil absent ou un rôle différent. La V63 ne distinguait pas ces cas ni la provenance du résultat. Les mandats, le statut d’inscription de groupe et les résultats de la sonde ne sont pas des critères de cette branche du code. Ne pas réutiliser les deux adresses sans confirmation de leur statut fictif.

[Essai isolé](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52386529497) · Profil fictif eleve9@example.invalid validé exclusivement sur émulateurs. Aucun mot de passe réutilisable. Aucun compte de recette Apprenant vérifié disponible sur staging à ce stade.

## Reprise physique

Le dépositaire confirme un compte exclusivement fictif ou fournit une boîte dédiée inutilisée, sans divulguer de secret. Sur un appareil de confiance en navigation privée, ouvrir [Nour staging](https://wat-connect-staging.ongwafaalturathinternational.workers.dev/nour-al-hidaya), puis « J’ai déjà un compte » et « Vérifier mon profil de recette ». Ce bouton se déconnecte après le contrôle du profil, sans lire les travaux.

- NH-AUTH ou NH-EMAIL · authentification non aboutie ou adresse non vérifiée.
- NH-MISSING ou NH-ROLE · profil absent ou rôle Apprenant non établi.
- NH-DENIED ou NH-UNKNOWN · lecture refusée ou données serveur non confirmées.
- NH-OK · adresse vérifiée et profil Apprenant confirmé, sans conclusion sur un groupe ou un mandat.
- AC-WEB-OK, AC-PROBE-DENIED ou AC-UNKNOWN · sonde Web confirmée, refus de la sonde combinée ou attestation inconnue. Un refus ne prouve pas à lui seul que Firestore impose App Check. Aucune qualification native déduite.

Poursuivre sur V63 avec le compte fictif confirmé uniquement. Sinon conserver les acquis. Ne transmettre que les codes. Ne jamais convertir un compte institutionnel.

[Android V66](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52386739563) · 48 ressources, variante essai66, version 66001 distincte de V63. La sonde Web ne valide pas Play Integrity.
- APK SHA-256 3399f38f3fb515e29cd6d3108255293e02b7e91474e29989b1d81effff5d2d0a
- Certificat de recette fa41da2ba7a54f3e43185b86cfce72495a593281095a67dbabb81cf2fc8ccb64
- Pilote non signé ac9e26704fbcf3fb15369f28e408933f5bd6846520145bb8cc6192b297882dbb

La tête de PR 5b0269162afd9262eeae8dc9aa8bfc5d1d512a99 corrige uniquement le test de routage après la séparation des deux messages. La révision applicative et les paquets restent ceux de 04b9f3c.

Staging V66 100 % · version 9c9ad7b2-7a60-4d63-bff1-6759434a9aa1 · déploiement 739d69d1-ab7a-42ce-8cc3-b633b47df676 · retour V65 8fedf255-191c-47cc-bc94-16a88115cd55. Serveur V50 et 25 liaisons préservés.
