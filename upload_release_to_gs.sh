#!/bin/bash
set -e

VERSION="$(node -e 'console.log(require("./package").version)')"

BUCKET="get.rookout.com"
INSTALLERS_DIR="/Users/distiller/project/installers/"

WINDOWS_FILE_NAME="Dynatrace Desktop App Setup ${VERSION}.exe"
WINDOWS_NO_SPACE_FILE_NAME="Dynatrace-Desktop-App-Setup-${VERSION}.exe"
MAC_DMG_FILE_NAME="Dynatrace Desktop App-${VERSION}.dmg"
MAC_DMG_NO_SPACE_FILE_NAME="Dynatrace-Desktop-App-${VERSION}.dmg"
MAC_ARM64_DMG_FILE_NAME="Dynatrace Desktop App-${VERSION}-arm64.dmg"
MAC_ARM64_DMG_NO_SPACE_FILE_NAME="Dynatrace-Desktop-App-${VERSION}-arm64.dmg"
MAC_ZIP_FILE_NAME="Dynatrace Desktop App-${VERSION}-mac.zip"
MAC_ZIP_NO_SPACE_FILE_NAME="Dynatrace-Desktop-App-${VERSION}-mac.zip"
MAC_ARM64_ZIP_FILE_NAME="Dynatrace Desktop App-${VERSION}-arm64-mac.zip"
MAC_ARM64_ZIP_NO_SPACE_FILE_NAME="Dynatrace-Desktop-App-${VERSION}-arm64-mac.zip"
LINUX_FILE_NAME="Dynatrace Desktop App-${VERSION}.AppImage"
LINUX_NO_SPACE_FILE_NAME="Dynatrace-Desktop-App-${VERSION}.AppImage"
LINUX_ARM64_FILE_NAME="Dynatrace Desktop App-${VERSION}-arm64.AppImage"
LINUX_ARM64_NO_SPACE_FILE_NAME="Dynatrace-Desktop-App-${VERSION}-arm64.AppImage"


# Only the platforms declared for this version in package.json ("releasePlatforms") were built.
# Exit code 0 = released, 1 = not released, anything else = a real error that must stop the upload.
is_released() {
  local status=0
  node ci/release-platforms.mjs has "$1" || status=$?
  if [ "${status}" -gt 1 ]; then
    exit "${status}"
  fi
  return "${status}"
}

echo "Starting upload to Google Storage Bucket: ${BUCKET}"
if is_released win; then
echo "Uploading Windows Installer..."
gsutil cp "${INSTALLERS_DIR}${WINDOWS_FILE_NAME}" "gs://${BUCKET}/dynatrace-desktop-application/windows/${WINDOWS_NO_SPACE_FILE_NAME}"
else
echo "Skipping Windows Installer (not released for version ${VERSION})"
fi

if is_released mac; then
echo "Uploading Mac Installers (DMG+ZIP)..."
gsutil cp "${INSTALLERS_DIR}${MAC_DMG_FILE_NAME}" "gs://${BUCKET}/dynatrace-desktop-application/mac/${MAC_DMG_NO_SPACE_FILE_NAME}"
gsutil cp "${INSTALLERS_DIR}${MAC_ARM64_DMG_FILE_NAME}" "gs://${BUCKET}/dynatrace-desktop-application/mac/${MAC_ARM64_DMG_NO_SPACE_FILE_NAME}"

gsutil cp "${INSTALLERS_DIR}${MAC_ZIP_FILE_NAME}" "gs://${BUCKET}/dynatrace-desktop-application/mac/${MAC_ZIP_NO_SPACE_FILE_NAME}"
gsutil cp "${INSTALLERS_DIR}${MAC_ARM64_ZIP_FILE_NAME}" "gs://${BUCKET}/dynatrace-desktop-application/mac/${MAC_ARM64_ZIP_NO_SPACE_FILE_NAME}"
else
echo "Skipping Mac Installers (not released for version ${VERSION})"
fi

if is_released linux; then
echo "Uploading Linux Installer..."
gsutil cp "${INSTALLERS_DIR}${LINUX_FILE_NAME}" "gs://${BUCKET}/dynatrace-desktop-application/linux/${LINUX_NO_SPACE_FILE_NAME}"

gsutil cp "${INSTALLERS_DIR}${LINUX_ARM64_FILE_NAME}" "gs://${BUCKET}/dynatrace-desktop-application/linux/${LINUX_ARM64_NO_SPACE_FILE_NAME}"
else
echo "Skipping Linux Installers (not released for version ${VERSION})"
fi

echo "Uploaded release successfully to ${BUCKET} !"
