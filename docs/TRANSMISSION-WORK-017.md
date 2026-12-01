# Transmission Work — lot 017

Complément à [Work 016](TRANSMISSION-WORK-016.md). Les cinq actions de #202 sont servies en boucle locale et restent hors des paquets web et Android. Les données, mandats et actes sont fictifs. Les tests HTTP sur émulateur et la vérification Chrome locale sont les preuves de Codex; Work n’a pas rejoué le scénario. La coordination confirme l’ascendance de #198 dans #201 et l’égalité des fichiers Secrétariat et tests avec #199.

| Étape #202 | Circuit Work 016 et scénarios | Exigence utilisateur et pièce attendue |
|---|---|---|
| Vérifier les pièces originales | Mandat, dépôt et contrôle, GED; W016-01/02/03 | Déposant et vérificateur séparés selon la règle applicable. Filtrer dossiers par rôle; saisir source, série, classification et version; rendre verdict et motif restreint, conserver original et historique. |
| Préparer le PV | Séance et GED; W016-02/03/04 | Le SG prépare la séance ou choisit un dossier autorisé. Ajouter convocateur, ordre du jour, présents/représentés, procurations, quorum et résultats; distinguer réunion reportée et tenue. Refuser si pièces obligatoires manquantes ou non qualifiées. |
| Contrôler les signatures fictives | Mandats, PV et décision; W016-01/02/04 | Associer Président et SG à la version exacte du PV. Contrôler pouvoirs à date, révocation et remplacement. Rendre visible l’état des visas au rôle habilité; changement de version impose une nouvelle instruction. |
| Contrôler l’acte fictif d’autorisation | PV et décision; W016-04/05 | Associer organe, décision, acte, autorité, périmètre et date. Afficher séparément PV signé, acte qualifié, décision adoptée et exécution autorisée. L’absence d’acte laisse la décision en attente. |
| Enregistrer l’exécution fictive | Notification et suivi; W016-04 | L’exécutant désigné garde date, avancement, justificatif et résultat. La Présidence suit séparément délibération, autorisation et exécution; la notification informe sans joindre de document privé. |

W016-06 à 08 relèvent de Finance, des présences et de la session. #202 ne couvre pas ces essais. Conserver l’ensemble des huit scénarios et relever les preuves à leur SHA. Les signatures du PV et les compétences des organes suivent les textes adoptés. Les champs, notifications, transitions et écrans ci-dessus sont des modalités proposées.

## Rapprochements Finance #203

Le test compare banque et portefeuille sur 500 mouvements fictifs, validation puis annulation, avec contrôle des deux soldes à chaque révision. Il détecte une différence d’une unité malgré une révision courante et demande une reconstruction à un changement de date. Avant d’écarter le recalcul intégral, prouver la parité des décomptes aussi bien que des montants. Dans l’écran d’écart, afficher support, période, révision, valeur registre, valeur projetée, différence, cause et justificatif. Demander un rapprochement séparé banque et portefeuille. Aucune nouvelle présentation réglementaire SMT du 552 n’est déduite de ce test.

## Confirmation et protection des données #204

Le test couvre une écriture en mémoire lorsque le cache persistant du Club n’a pas démarré, puis une déconnexion hors réseau et la confirmation après reconnexion. À qualifier sur appareil de recette et avec comptes fictifs :

1. Indiquer état local, en attente, confirmé ou à reprendre pour les écritures de personnel et de volontaires. Un délai ou une perte réseau conserve le dossier dans le périmètre autorisé.
2. En cas de déconnexion avec écriture en attente, afficher l’attente et permettre la reprise après reconnexion. Vérifier une confirmation unique avant la transition prévue et aucune fuite de sélection ou de données lors de la session suivante. Contrôler séparément cache persistant et état mémoire.
3. Tester utilisateur suivant, droit retiré et retour du réseau. Le contexte du premier utilisateur ne devient pas visible ou éditable dans le second; le message n’expose aucune pièce.
4. Vérifier saisie assistée par agent habilité sans e-mail et sans smartphone du bénéficiaire. Donner une référence de suivi et conserver uniquement les données nécessaires. Distinguer identité du bénéficiaire et compte de l’agent.

#151, #152, #153 et DS003-A restent ouverts. Les clôtures restent suspendues. Aucun contenu interne ff09942 utilisé ou diffusé.
