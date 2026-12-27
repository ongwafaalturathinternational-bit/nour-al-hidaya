# Conservation WAT Connect V44 RC1

PR #322 • 8b2d22dc9f8b0f9ee18845b2cc262b921b72ec22. Branche d’archive indépendante. Ne pas fusionner ou déployer. Aucun secret de restauration dans ce dépôt.

Dans une copie isolée de cette branche, contrôler les segments, puis saisir la phrase privée dans GnuPG. Conserver la clé et le contenu restauré hors du dépôt.

    sha256sum -c SHA256SUMS
    cat V44.gpg.0{0,1,2,3} > ../V44.gpg
    gpg --output ../V44-conservation.zip --decrypt ../V44.gpg
    unzip -t ../V44-conservation.zip

SHA-256 du ZIP restauré

    d040f5c0b0bd56a5d6f4bd38b0b024246c39d2d3cec724ccb58918eda3091634

Extraire le ZIP dans un répertoire privé, vérifier finalisation/SHA256SUMS depuis finalisation, puis consulter QUALIFICATION.md. Le ZIP du cycle contient les sauvegardes Git autonomes et leurs instructions dans V44/BILAN.md.
