# Recette mobile isolée

Le candidat fonctionnel de départ est #298, commit `84c58b26cb0d470469c0764281b03f12da03ea2d`. Utiliser le [paquet Web Cloudflare de ce commit](https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya/actions/runs/49566017762/artifacts/16892933566). Son SHA-256 est `4de6f636358c1d2d0597696855c05cfcf6a5985d041c1ce79036360947afc9c5`.

## Visite mobile

Le générateur construit un paquet distinct qui conserve le portail, l’animation, la recherche publique, la vitrine et l’entrée Nour. Le bandeau signale la consultation. Firebase, les routes métier, les envois, le mode de démonstration Nour et la mise en cache hors connexion sont désactivés. La sortie contient les empreintes des fichiers servis et une configuration Workers Assets sans liaison de données, sans route publique et sans URL de version par défaut.

```text
python scripts/prepare-mobile-review.py wat-ci-16892933566.zip --revision 84c58b26cb0d470469c0764281b03f12da03ea2d --sha256 4de6f636358c1d2d0597696855c05cfcf6a5985d041c1ce79036360947afc9c5 --output wat-visite-mobile.zip
```

### Autorisation de mise à disposition

Autoriser séparément le Worker de visite `wat-connect-recette-mobile`, une politique Cloudflare Access limitée aux personnes de recette et l’ouverture de sa route HTTPS. Vérifier avant l’ouverture que les offres existantes couvrent l’opération à 0 FCFA. N’utiliser un créneau d’essai ni un basculement de plan pour satisfaire cette condition. Conserver fermées les URL de version. Valider le refus d’accès en navigation privée avant de communiquer l’adresse. L’origine staging existante et sa version en service sont exclues de cette opération. La fermeture de la route dédiée met fin à la visite. [Access sur Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) · [Tarification Workers](https://developers.cloudflare.com/workers/platform/pricing/).

## Recette métier avec comptes fictifs

La recette Auth, Firestore, inscriptions, présences ou écriture hors connexion utilise le paquet staging attesté, sur l’environnement `wat-connect-staging` après autorisation spécifique. Avant l’essai, qualifier les règles effectivement publiées, les comptes fictifs et leurs périmètres, App Check et les routes privées nécessaires. L’identité Cloudflare Access limite la distribution du site. Les droits dans l’application restent vérifiés par Firebase et les services métier. La recette de la GED reste conditionnée au stockage autorisé et à son coût.

Avant promotion, rapprocher le SHA servi du manifeste, vérifier le refus des accès non autorisés et relever la version de retour arrière. Préserver les écritures locales en attente. Maintenir ouverts #151, #152, #153 et DS003-A et suspendre les clôtures.
