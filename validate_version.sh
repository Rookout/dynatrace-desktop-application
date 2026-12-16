#!/bin/bash
set -e

# Get current version from package.json file
CURRENT_VERSION="$(node -e 'console.log(require("./package").version)')"
# Add "v" prefix
CV_WITH_V="v$CURRENT_VERSION"

# Get all tags exists
TAGS="$(git tag -l)"


# check if current version already has a tag which means the publish will fail
# (the bump also moves the releasePlatforms declaration to the new version, keeping its platforms)
[[ $TAGS =~ (^|[[:space:]])$CV_WITH_V($|[[:space:]]) ]] && \
echo "a release tag with version $CV_WITH_V already exists - updating version and rerunning CI" && \
npm version patch -m "Bumping patch version after CI version conflict" && \
node ci/release-platforms.mjs sync-version && git add package.json && git commit --amend --no-edit && git push && \
exit 1

echo 'no version conflicts found'
