#!/usr/bin/env bash
set -u
docker ps --format '{{.Names}} {{.Status}}'
# ADB via a throwaway client container on host network (nothing exposed publicly)
docker run --rm --network host -v "$PWD:/work" alpine:3 sh -c '
  apk add -q android-tools >/dev/null 2>&1 || apk add -q adb
  adb connect 127.0.0.1:5555 && adb -s 127.0.0.1:5555 shell getprop sys.boot_completed'
curl -skI "https://${CLOUD_PHONE_DOMAIN:-localhost}" | head -n 1 || true
