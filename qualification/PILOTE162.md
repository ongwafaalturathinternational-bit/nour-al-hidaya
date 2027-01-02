# Pilote V119 · remise hors Cloud

Trousse de vérification publique, sans clé ni outil de génération. Garder l’APK de recette V109 séparé du pilote. Conserver l’original V119 non signé et les références publiques sous garde indépendante.

1. Sur poste isolé, comparer le SHA-256 de la trousse à sa référence de remise puis vérifier SHA256SUMS. La procédure de signature reste celle du dossier présidentiel. Le dépositaire doit disposer d’une autorisation et du certificat public attendu.
2. Pour comparer les contenus après signature, utiliser Python 3 et `python3 charge-pilote162.py WAT-V119-pilote-non-signe.apk WAT-V119-pilote-signe.apk`. Contrôler aussi la signature Android et l’alignement avec apksigner et zipalign. Le seul contrôle des contenus ne vérifie pas la signature.
3. Pour une mise à jour de la même identité pilote uniquement, avec Node et Android Build Tools, lancer `node continuite-pilote.mjs . ancien.apk nouveau.apk SHA256_CERTIFICAT_PUBLIC`. Un refus suspend la remise. Ne pas désinstaller l’application existante.
4. Vérifier localement avec `node attestation-pilote.mjs nouveau.apk google-services.json reference.json`. Le fichier de référence approuvé contient sha256, appId, packageName et provider playIntegrity. Ne jamais transmettre ces fichiers dans la discussion. La preuve de verdict natif et la qualification des mises à jour restent distinctes.
