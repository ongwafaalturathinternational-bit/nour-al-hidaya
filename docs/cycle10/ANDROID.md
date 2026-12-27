# Recette physique de WAT Connect V45 RC1 • fiche opérateur

**État initial** • APK construit et signature de débogage vérifiée. Les 48 ressources correspondent aux paquets Web. L’installation physique, l’attestation et le parcours natif ne sont pas acquis. Ne pas transposer les résultats Android émulé de la V44.

## Préparation privée

Utiliser l’APK WAT-V45-recette.apk restauré en privé depuis archives/cycle9-8a69a9f, sans déposer la clé sur GitHub. Ne jamais confier de mot de passe, cookie, clé privée, code à usage unique ou jeton dans un ticket ou la discussion. Prévoir un Samsung A12 de recette et un second appareil de comparaison à disposition du responsable. Aucun appareil personnel ni profil comportant des données réelles. Relever modèle, Android, WebView et heure UTC sans numéro de série.

1. Sur le poste de recette, contrôler le fichier avant transfert. Attendre le SHA-256 e8ed3312c10f65050782d924b6ea12180d70c80cffd67f6845a7dc711b8ccee4. Avec les outils Android déjà disponibles, vérifier la signature et le manifeste. Attendre org.wafaalturath.watconnect.staging.pilote.essai45 et le code 45001. Arrêter si l’identité diffère ou si le paquet est déjà présent. Ne pas remplacer V44 ou un pilote.
2. En mode avion, Wi-Fi et données mobiles coupés, installer uniquement sur un terminal de recette autorisé. Si l’appareil refuse, ne pas désactiver les protections. Vérifier le démarrage à froid, la rotation, la réouverture après arrêt forcé, la navigation locale en français, anglais et arabe et les messages hors ligne. Vérifier qu’aucun profil réel n’est affiché. Un écran vide, un blocage ou une demande de privilège imprévue impose l’arrêt.
3. Réserver le volet connecté à une recette dédiée sans données réelles. Faire ouvrir les sessions par le dépositaire dans l’interface de connexion sur le terminal contrôlé. Ne jamais exporter de session. Utiliser un apprenant fictif vérifié commun aux deux appareils, puis un second apprenant fictif pour tester le cloisonnement. Pour le bureau, utiliser uniquement un agent de test déjà habilité aux deux groupes synthétiques. Si ces profils n’existent pas, suspendre le volet concerné. Aucune création de droits ni modification de règle.
4. Sur un environnement synthétique autorisé, saisir hors ligne progression et réflexion sur A. Garder B ouvert. Reconnecter A puis B. Sur V45 observer l’état avant actualisation puis après reconnexion au compte ou rechargement. Inverser les appareils. Le correctif de la PR 326 n’est pas inclus dans V45. Vérifier l’absence de doublon et la séparation après changement de compte. Tester la reprise chiffrée de la présence puis de la séance du groupe A avec une saisie ouverte en B. Exiger la conservation du groupe, de l’élève et du brouillon B. Ne jamais confirmer une opération dans un registre réel.
5. App Check Web exige l’origine staging autorisée, une session de personnel fictive vérifiée, le fournisseur reCAPTCHA Enterprise existant et une attestation valide. Interroger la sonde GET /api/staff/recipe/app-check depuis l’application. Ne conserver que le statut et la plateforme. Le 401 anonyme ne valide pas le cas positif. Aucun jeton de débogage. L’application native est exclue du fournisseur Web et la liste actuelle ne contient que l’application Web. Pour qualifier Android, faire confirmer en lecture seule le couple identifiant de paquet et certificat, l’enregistrement Firebase Android et le fournisseur Play Integrity. Une éventuelle modification, distribution Play ou extension de liste requiert une décision distincte. Ne pas contourner les vérifications.
6. Terminer les sessions, contrôler l’effacement des vues et des files du compte précédent. Ne supprimer ni données, ni comptes, ni ancienne application sans mandat. Conserver uniquement des constats anonymes.

| Contrôle | Résultat | Preuve anonymisée |
|---|---|---|
| Empreinte, signature et coexistence | À faire | |
| Deux démarrages et navigation locale | À faire | |
| Inscription exclue, connexion et séparation | À faire | |
| Deux sens de synchronisation | À faire | |
| Présence, séance, brouillon B | À faire | |
| Attestation Web puis native | À faire séparément | |
| Déconnexion des deux appareils | À faire | |
