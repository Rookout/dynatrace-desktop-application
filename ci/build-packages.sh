#!/bin/bash
set -e

# Builds, signs and publishes the installers of the platforms declared for this version in
# package.json ("releasePlatforms"). See ci/release-platforms.mjs.
node ci/release-platforms.mjs validate
FLAGS="$(node ci/release-platforms.mjs flags)"
echo "Packaging with electron-builder flags: ${FLAGS}"

export ELECTRON_BUILDER_ALLOW_UNRESOLVED_DEPENDENCIES=true
# FLAGS is intentionally unquoted so that it splits into separate arguments
yarn electron-builder ${FLAGS} -p always
