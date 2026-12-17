// Checked 2026-12-17. Prices change; checkout total (term+tax) is binding.
// Chosen pilot: cheapest viable North-America box for ONE software-rendered
// redroid instance (720p). Not a multi-user fleet size.
export const CLOUD_PHONE_SERVER = {
  provider: "OVHcloud", plan: "VPS-2 (2027)", region: "Beauharnois, Canada",
  vcpu: 4, ramGb: 8, diskGb: 75, diskType: "NVMe", bandwidth: "1 Gbps, unlimited traffic (non-APAC)",
  priceFromCadMonthly: 11.64, // OVH Canada page "from" rate, checked 2026-12-17
  usMonthlyUsd: 10.0, us12MonthUsdMonthly: 8.5, approxCadMonthlyAtUsRate: 14.48, // USD/CAD 1.4475, 2026-12-17
  under40Cad: true, status: "ready, awaiting Merlin yes to provision",
  sources: [
    "https://www.ovhcloud.com/en-ca/vps/",
    "https://help.contabo.com/en/support/solutions/articles/103000428079-contabo-cloud-server-pricing-overview",
  ],
};
export const CLOUD_PHONE_ALTERNATIVES = [
  { provider:"Contabo", plan:"Cloud VPS 4, US East", specs:"4 vCPU / 8 GB / 100 GB SSD / 200 Mbit/s", price:"EUR 7.95/mo ex-VAT (6.40 + 1.55 location) + EUR 2 setup on monthly term", note:"Headline-cheaper in EU (EUR 6.40); US location fee + slower disk/port erase most of the gap vs OVH Canada." },
  { provider:"Hetzner", plan:"CPX32 Helsinki (orderable 8 GB)", specs:"4 vCPU / 8 GB / 160 GB NVMe", price:"EUR 30.49/mo ex-VAT (~CAD 47.12) — OVER $40 CAD flag", note:"Cheap CX33 EUR 8.99 listed but unavailable for new orders Dec 2026; CPX22 2vCPU/4GB EUR 16.99 too small for software rendering + streaming." },
  { provider:"Vultr / Linode (Akamai)", plan:"8 GB shared", specs:"4 vCPU / 8 GB", price:"USD 40 / USD 48 per mo (~CAD 57.90 / 69.48) — OVER $40 CAD flag", note:"4 GB tiers USD 20-24 too small for the pilot." },
];
export const APP_ACCESS = [
  { kind:"Android APK / F-Droid", works:true, note:"Installs in the cloud Android (redroid). No Google Play services in the stock image: Play-only / Play-Integrity apps may refuse." },
  { kind:"Web apps & PWAs", works:true, note:"Run in cloud Chrome/Firefox or as installed PWAs; also reachable by deep link from Olympus." },
  { kind:"Deep links", works:true, note:"olympusverse links open the matching cloud app / web fallback." },
  { kind:"iOS native apps", works:false, note:"Cannot legally run on our server. Apple licences iOS to Apple hardware only; there is no legal iOS container. Alternatives: the app's web/PWA version, Android version, or keep it on your iPhone." },
];
