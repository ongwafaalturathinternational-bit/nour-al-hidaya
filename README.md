# WAT Connect • Conservation chiffrée du cycle 12

Branche indépendante à conserver sans fusion. Utiliser la clé privée de conservation V44 dans un répertoire privé.

    sha256sum -c SHA256SUMS
    gpg --output Cycle12.zip --decrypt Cycle12.gpg
    sha256sum Cycle12.zip
    unzip -t Cycle12.zip

SHA-256 après restauration

    4c8e2c884a78d7f420847d8556ab5a09a6fa14bb48f8abb2945e6a5f6dd69b81  Cycle12.zip

Le dépôt incrémental joint s’applique à la révision a964d9e1e98280e2f4b035418c33f0023d838b51 de campagnes.bundle du cycle 11. Les outils binaires du laboratoire restent séparés.
