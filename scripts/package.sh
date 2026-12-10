#!/bin/sh
set -eu

plugin=decky-straight-to-play
staging=$(mktemp -d)
trap 'rm -rf "$staging"' EXIT

mkdir -p "$staging/$plugin/dist"
cp LICENSE package.json plugin.json "$staging/$plugin/"
cp dist/index.js dist/index.js.map "$staging/$plugin/dist/"
(cd "$staging" && zip -qr "$plugin.zip" "$plugin")
mv "$staging/$plugin.zip" "dist/$plugin.zip"
