# WAT Connect • Conservation chiffrée du cycle 11

Branche autonome. Ne pas fusionner. Contrôler les segments dans un répertoire privé, puis déchiffrer avec la phrase de conservation V44 remise hors dépôt.

    sha256sum -c SHA256SUMS
    cat Cycle11.gpg.* | gpg --output Cycle11.zip --decrypt
    sha256sum Cycle11.zip
    unzip -t Cycle11.zip

Après extraction, vérifier le manifeste interne depuis le répertoire extrait. Les dépendances binaires de laboratoire sont conservées séparément. Empreinte du ZIP restauré

b212e6bcacc8773401a243295e32b841200015619edc17eb543695534c7e9476  Cycle11.zip
