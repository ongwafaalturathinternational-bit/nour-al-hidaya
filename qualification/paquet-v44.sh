#!/usr/bin/env bash
set -euo pipefail
[[ "$GITHUB_REPOSITORY" = ongwafaalturathinternational-bit/nour-al-hidaya ]]
gh api "repos/$GITHUB_REPOSITORY/actions/artifacts/17980090386/zip" > "$RUNNER_TEMP/web44.zip"
echo "2977fe44f42ebfec3710675783bbb36c274b9f7ced7c69bbbd0eac50aafd4506  $RUNNER_TEMP/web44.zip" | sha256sum -c -
unzip -q "$RUNNER_TEMP/web44.zip" -d web-dist
grep -Fq 'data-wat-staging-revision="8b2d22dc9f8b0f9ee18845b2cc262b921b72ec22"' web-dist/index.html
