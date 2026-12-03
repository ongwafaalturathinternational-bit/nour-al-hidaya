# Transmission fonctionnelle Work — lot 006

## Candidat et protocole

Candidat conditionnel : `1e919559a736ac6f18ca225d261e7800052ef149`. CI Agenda/Nour 46498905483, Firestore 46498905546 et Android 46498905471 réussies. Staging distant reste à attester. Employer uniquement profils, données et installations de recette.

| Cas / priorité | Précondition | Action et preuve d’acceptation |
|---|---|---|
| A06-01 / P1 | Appareil de test, deux APK autorisés, SHA et manifestes relevés | Installer la version de contrôle et la version staging. Vérifier qu’elles coexistent et qu’une mise à jour de staging ne remplace pas l’autre. Relever les deux identifiants, versions et captures. |
| A06-02 / P1 | Deux installations et une file fictive dans chaque application | Passer hors ligne, utiliser chaque app, relancer et reconnecter. Constater files séparées, reprise propre et versions conservées. Aucun effacement ni désinstallation. |
| F06-01 / P1 | Build attesté, configurations et comptes fictifs | Vérifier projet, Auth, Firestore et stockage sur web et Android. Une configuration incohérente bloque l’initialisation avant toute écriture; vérifier en environnement isolé. |
| F06-02 / P1 | Staging distant attesté, deux rôles fictifs | Vérifier lecture autorisée, action hors rôle refusée et isolation des réponses et reçus. Relever projet, version des règles, profil et résultat. |
| N06-01 / P1 | Préconditions W002-07 | Reprendre la file Nour, vérifier l’état après rechargement et la donnée récente. Tracer confirmation et résultat en ordre. Maintenir #151 et DS003-A ouverts. |

## Dossiers d’implémentation pour Codex

| Lot | Dépendance | Attendu et critère d’acceptation |
|---|---|---|
| P1 Mandats et habilitations | Matrice et autorité validées | Droit accordé sur fonction, mandat, période et périmètre. Tester expiration, révocation, conflit d’intérêts et changement de projet avec trace d’audit. |
| P1 Courrier et décisions | GED, calendrier, règles d’émission | Affectation, réunion, PV et décision reliés à un dossier. La version remaniée exige un nouveau visa. Aucun accès aux pièces hors périmètre. |
| P1 Terrain et opérations | Affectations, méthodes de preuve, gestion des stocks | Saisie assistée utilisable sans courriel ni smartphone personnel. Une remise met à jour le lot autorisé, l’état de présence et le rapport agrégé. En cas de coupure, la reprise ne duplique aucune opération. |
| P1 Finance et clôture | Plan et régime confirmés; données et pouvoirs rapprochés | Construire journal, livre, balance et états réconciliables par pièce et exercice. Préserver le gel de clôture; toute réactivation exige l’autorité serveur, la double autorisation applicable et la preuve de rectification. |
| P1 Confidentialité de session | SHA de recette et profils fictifs | Vérifier purge du détail et du contenu imprimable au changement de compte. #152 reste ouvert jusqu’à qualification en navigateur. |

#151, #152, #153 et DS003-A restent ouverts. Tests techniques et recette métier consignés séparément. Aucun déploiement autorisé par ce dossier.
