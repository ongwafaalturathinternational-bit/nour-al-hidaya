# Cycle 18 · Vérification de l’adresse V68

[PR 349](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/pull/349) · b82e5dd8bdddabb932b364b8e094f0fe8651d57f · paquet Web 18102273257 · SHA-256 d79681664b9178fd50e57807a850b5c9fffcd0c4e75858766926d5350f804ffb.

A12 V67 · le message « Profil enregistré. Envoi du courriel non confirmé » est émis après création du compte et acquittement Firestore. Pas de message trouvé dans la boîte dédiée selon la Présidence. Cause initiale non journalisée. Aucune réinscription. Conserver les versions précédentes.

[Qualification sur émulateurs](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/52420568439) · compte fictif préexistant, vérification du profil sans envoi, renvoi unique, lien vérifié et accès individuel. Pas de synchronisation des travaux avant confirmation du courriel.

Sur [Nour staging](https://wat-connect-staging.ongwafaalturathinternational.workers.dev/nour-al-hidaya), utiliser « J’ai déjà un compte » et « Vérifier mon profil de recette ». NH-EMAIL confirme le profil serveur en attente de vérification. Saisir à nouveau les mêmes identifiants, choisir une fois « Renvoyer le courriel de vérification ». NH-SENT indique une demande acceptée par Firebase, livraison à constater séparément. NH-LIMIT ou NH-QUOTA impose de suspendre les demandes. NH-NET ou NH-SEND indique un envoi non confirmé. En cas de NH-OK, aucun renvoi. Ne communiquer que les codes de statut. Reprendre ensuite les essais de conservation et de synchronisation avec le PC.

Staging V68 à 100 % · version f8bb11e8-9f76-44bb-b5ae-3d6e0cc77f75 · déploiement d8f76cdd-572d-4a4c-85c8-41c768b4442a · retour V67 ee3aa25f-64ec-48ef-9627-c2c24c080297. Serveur V50 inchangé et 25 liaisons conservées.
