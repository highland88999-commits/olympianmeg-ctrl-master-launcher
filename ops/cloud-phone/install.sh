#!/usr/bin/env bash
# Cloud Phone pilot installer — Ubuntu 24.04, OVHcloud VPS-2 (or any 4vCPU/8GB KVM).
# Run as root on a FRESH server, after Merlin says yes to provision. Idempotent-ish.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "run as root"; exit 1; }
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl gnupg ufw fail2ban "linux-modules-extra-$(uname -r)" || true
# Kernel needs binderfs (redroid) + dma_heap for software-rendered streaming.
modprobe binder_linux devices="binder,hwbinder,vndbinder" || echo "WARN: binder module not loaded - check kernel config CONFIG_ANDROID_BINDERFS"
grep -q binder /proc/filesystems || echo "WARN: binderfs not in /proc/filesystems"
ls /dev/dma_heap/system >/dev/null 2>&1 || echo "WARN: /dev/dma_heap/system missing - software stream may be black"
sysctl -w kernel.pid_max=65535 >/dev/null || true
# Docker (official apt repo)
if ! command -v docker >/dev/null; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" > /etc/apt/sources.list.d/docker.list
  apt-get update -y && apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi
# Firewall: SSH + HTTPS only. ADB/streamer stay localhost behind Caddy.
ufw allow OpenSSH; ufw allow 443/tcp; ufw allow 80/tcp; ufw --force enable
cd "$(dirname "$0")"
[ -f .env ] || { cp .env.example .env; echo "Edit .env (domain + password hash), point DNS at this server, then re-run."; exit 2; }
docker compose pull
docker compose up -d
echo "Boot takes 1-3 min. Then: ./healthcheck.sh"
