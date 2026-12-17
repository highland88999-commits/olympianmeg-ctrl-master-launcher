# Cloud Phone — server runbook (pilot, NOT provisioned)

Status: **ready, awaiting Merlin yes to provision.** Nothing has been bought,
signed up for, or provisioned. Checked 2026-12-17.

## Chosen server (cheapest viable, North America)
**OVHcloud VPS-2 (2027), Beauharnois, Canada — 4 vCPU / 8 GB RAM / 75 GB NVMe /
1 Gbps unlimited traffic. From $11.64 CAD/mo** on OVH's Canada page
(https://www.ovhcloud.com/en-ca/vps/); US list is $10.00 USD/mo month-to-month
($8.50/mo on 12 months) ≈ $14.48 CAD at USD/CAD 1.4475 (2026-12-17).
Either way **well under the $40 CAD/mo flag**. Confirm term + tax at checkout —
the "from" rate is the longer-term rate; do not prepay 12 months until the pilot boots.

Why this size: one redroid device needs ~1 core + 1.5 GB idle-ish, ~1 core per
720p software-encoded stream, and software (CPU) rendering can eat most of
4 vCPUs in 3D apps. 2 vCPU / 4 GB boxes are too small; 8 GB is the floor.
No GPU at this price: light apps, browsers, media, messaging = fine at 720p30;
3D games = slow. That is the honest limit of the cheap tier.

## Alternatives checked 2026-12-17
| Provider | 4vCPU/8GB plan | Price | Verdict |
|---|---|---|---|
| Contabo | Cloud VPS 4 US East, 100 GB SSD, 200 Mbit/s | €7.95/mo ex-VAT (€6.40+€1.55 location) + €2 setup monthly term | EU headline €6.40 is cheapest anywhere, but US fee + SSD + 200 Mbit/s erase the gap; source: https://help.contabo.com/en/support/solutions/articles/103000428079-contabo-cloud-server-pricing-overview |
| Hetzner | CPX32 Helsinki, 160 GB NVMe | €30.49/mo ex-VAT ≈ $47.12 CAD | **Over $40 CAD.** Cheap CX33 (€8.99) listed unavailable for new orders Dec 2026; CPX22 (2/4GB, €16.99) too small |
| Vultr / Linode | 8 GB shared | $40 / $48 USD/mo ≈ $57.90 / $69.48 CAD | **Over $40 CAD** |

## Architecture
Phone browser (Olympus /cloud-phone) → HTTPS + basic auth (Caddy, auto-TLS) →
ws-scrcpy-web (H.264 WebSocket stream, touch/key back-channel) → ADB on
localhost only → redroid Android 13 container (privileged, software rendering,
720×1280@30) → APK/F-Droid apps, PWAs, web apps, deep links.
Per-user isolation for real users = one container + data volume per user and
Olympus-issued session tokens in front of Caddy — NOT in this pilot (single
instance, basic auth). Do not onboard other users on the pilot auth.

Honest limits: no Google Play services in stock redroid (Play-Integrity apps
may refuse); ARM-only native apps run via translation, slower/may fail;
**iOS native apps cannot legally run on a server** (iOS is licensed to Apple
hardware) — web/PWA/Android versions or the user's own iPhone only.

## Provision steps (only after Merlin's yes)
1. Order OVHcloud VPS-2, Beauharnois, Ubuntu 24.04, month-to-month first.
   Stop and report if checkout total exceeds $40 CAD/mo.
2. DNS: point the chosen subdomain at the server IP.
3. Copy this folder to the server, `cp .env.example .env`, set domain/user and
   a password hash (`docker run --rm caddy:2 caddy hash-password`).
4. `sudo ./install.sh` (Docker, binder modules, firewall: SSH+80/443 only).
5. `./healthcheck.sh` — expect `sys.boot_completed = 1`.
6. Open https://<domain>, sign in, connect ADB device 127.0.0.1:5555 in the
   streamer UI, confirm picture + touch on Merlin's phone (phone verdict).
7. Install pilot APKs via `adb install` (F-Droid first), then wire Olympus
   launch route to hand out the stream URL (separate round, token auth).

## Security rules
ADB 5555 localhost-only, never public (no password, full control). Streamer
only behind Caddy TLS+auth. `.env` never committed. Snapshot before upgrades.
