#!/usr/bin/env bash
# Lecture seule par un administrateur déjà authentifié. Aucun lancement.
set -euo pipefail
repo=ongwafaalturathinternational-bit/nour-al-hidaya
public=$(gh api "repos/$repo" --jq '.visibility') || exit 2
[[ "$public" == public ]] || { echo 'ARRÊT • gratuité non établie';exit 2; }
days=$(gh api "repos/$repo/actions/permissions/artifact-and-log-retention" --jq '.days') || {
 echo 'ARRÊT • obtenir une preuve de la politique effective auprès de l’administration GitHub'; exit 2; }
[[ "$days" =~ ^[1-7]$ ]] || { echo 'ARRÊT • rétention supérieure à sept jours ou inconnue';exit 2; }
date -u '+Contrôle du %Y-%m-%d %H:%M UTC'
printf 'Dépôt public, délai déclaré par GitHub pour artefacts et journaux %s jour(s).\n' "$days"
echo 'Restent à attester les copies, la purge dans les 168 h, le tarif de la machine, le témoin et le PV. Aucun lancement.'
