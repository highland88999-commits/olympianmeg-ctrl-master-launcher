import { inter } from './fonts';
import './globals.css';
import EconomyHeartbeat from '@/components/economy/EconomyHeartbeat';
import LingeringDecayHeartbeat from '@/components/anti-life/LingeringDecay';
import { RadioProvider } from '@/components/radio/RadioProvider';
import RadioBar from '@/components/radio/RadioBar';
import BroadcastListener from '@/components/broadcast/BroadcastListener';
import NativeBridge from '@/components/NativeBridge';
import BugReportButton from '@/components/BugReportButton';
import ReferralCapture from '@/components/affiliates/ReferralCapture';
import RealmCalloutGuard from '@/components/RealmCalloutGuard';
import WorldPersistence from '@/components/world/WorldPersistence';
import MusePortal from '@/components/MusePortal';
import Concourse from '@/components/Concourse';
import SocialLayer from '@/components/social/SocialLayer';
import VitalsHud from '@/components/vitals/VitalsHud';
import WorldSoundGuard from '@/components/world/WorldSoundGuard';
import UniversalRealmShell from '@/components/world/UniversalRealmShell';
import HunterOverlay from '@/components/hunters/HunterOverlay';
import JsonLd from '@/components/JsonLd';
import ChristmasOverlay from '@/components/ChristmasOverlay';
import { LanguageProvider } from '@/lib/i18n';


const SITE_URL = 'https://olympusverse.com';
// Home-page copy (Merlin, 2026-12-04): "/" is about THE HUB itself — the
// central space you arrive in — and the Concourse that runs it. Grounded in
// components/Concourse.jsx: the Concourse Orb (bottom right, drag it
// anywhere, tap to open) opens the merged menu — the portal menu (portal
// tiles to every world) beside the tile menu (Hub, Portals, Tour, Intro,
// Guide, Night Grid, Bike, Renewal, Muse, Phone, Calls, Radio, Store,
// Alerts, Profile, Settings, Bug, FINTRAC). Hold a tile 2s to pin it out
// onto the hub as its own floating button. "Over 200 worlds" is honest and
// cannot go stale the way an exact count did (the old "135" was wrong — the
// real satellite count is 233).
const SITE_DESCRIPTION = 'The hub is the central space you arrive in. Tap the Concourse Orb to open the portal menu and step through to over 200 worlds, games, shops, and tools.';
const SITE_OG_DESCRIPTION = 'Olympus starts at the hub — the central space you arrive in. Tap the Concourse Orb to open the portal menu: portal tiles lead to over 200 worlds, and the tile menu holds the hub\u2019s tools — Tour, Guide, Radio, Store, Muse, Phone, and more. Hold any tile for two seconds to pin it out onto the hub as its own floating button.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    // NOTE (SEO, 2026-12-04): the `default` title is rendered as-is — the
    // template does NOT apply to it — so the default must carry the brand
    // itself, or the home <title> would read "The Hub" with no brand.
    default: 'The Hub | NEXUS VORTEX',
    template: '%s | NEXUS VORTEX',
  },
  description: SITE_DESCRIPTION,
  // Home canonical: safe here because EVERY sub-route now sets its own
  // canonical in its own layout, which replaces this one. The home page is
  // the only route that keeps it.
  alternates: { canonical: SITE_URL },
  keywords: [
    'NEXUS VORTEX',
    'Olympus hub',
    'Concourse',
    'portal menu',
    'pocket universes',
    '3D worlds',
    'metaverse',
    'browser games',
    'virtual worlds',
    'Olympus',
    'online games',
    'virtual shopping',
    'digital art',
  ],
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'NEXUS VORTEX',
  },
  openGraph: {
    title: 'The Hub | NEXUS VORTEX',
    description: SITE_OG_DESCRIPTION,
    url: SITE_URL,
    siteName: 'NEXUS VORTEX',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 600,
        alt: 'NEXUS VORTEX — the hub: the Concourse Orb opens the portal menu to every world',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The Hub | NEXUS VORTEX',
    description: SITE_OG_DESCRIPTION,
    images: ['/og-image.png'],
  },
  // No global canonical here (SEO fix, 2026-10-13): a layout-level canonical
  // is inherited by EVERY route, so all subpages used to declare the
  // homepage as their canonical URL. Per-route canonicals are owned by
  // route layouts and lib/seo.js programMetadata(). The one exception is the
  // home canonical above: every sub-route sets its own, which replaces it,
  // so only "/" keeps it.
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  themeColor: '#050505',
  width: "device-width",
  initialScale: 1,
  // NOTE (mobile program 2026-09-29): maximumScale/userScalable deliberately
  // absent — pinch zoom must stay available (WCAG). Do not re-add.
};

export default function RootLayout({ children }) {
  // Dec 7, 2026 — roofs round, city-change flash: the dark background is
  // inline on <html>/<body> (not only in globals.css) so the very first
  // paint of a full document load is dark #050505 — the same value the
  // stylesheet sets — instead of the browser's default white showing
  // until the CSS arrives.
  return (
    <html lang="en" className="dark" style={{ background: '#050505' }}>
      <body className={`${inter.className} bg-[#050505] antialiased text-white`} style={{ background: '#050505' }}>
        <JsonLd />
        <ChristmasOverlay />
        {/* iOS long-press callout + selection kill for realm/game views
            (auto-detects full-viewport game canvases; chat/forms/inputs
            keep working). Mounted once — every realm inherits it. */}
        <RealmCalloutGuard />
        {/* Affiliate ?ref= capture + bind on any landing page/session
            (renders nothing) — the Auth panel alone lost referrals. */}
        <ReferralCapture />
        {/* Return-to-base BASE orb: renders only when a 3D world has
            registered its pose adapter (spawn persistence sweep). */}
        <WorldPersistence />
        {/* LanguageProvider lives at the ROOT (Merlin, 2026-10-21):
            layout-level components (the Concourse, the season pill)
            translate too — page.jsx keeps its nested instance; both
            initialize from the same localStorage language. */}
        <LanguageProvider>
        <RadioProvider>
          <NativeBridge />
          <EconomyHeartbeat />
          {/* Lingering decay (Merlin, 2026-11-15): a visit to
              Anti-Life leaves a 10-minute decay that follows the
              user everywhere — the heartbeat owns the timer, the
              drain overlay, the shared spots, and infection. */}
          <LingeringDecayHeartbeat />
          {/* The Doomsday countdown moved into the top of the
              Concourse, styled gold (Merlin, 2026-10-20) — see
              DoomsdayStrip in components/DoomsdayBanner.jsx, rendered
              by components/Concourse.jsx. Hub-only, removes itself
              when the lock lifts on Dec 11. */}
          {children}
          <RadioBar />
          <BroadcastListener />
          <BugReportButton concourse />
          <MusePortal concourse />
          {/* The Concourse: one glass holoframe housing every hub
              floater (Orb + tiles + pins). See components/Concourse.jsx. */}
          <Concourse />
          {/* Social presence (Dec 20): Facebook-style banners down from
              the top, Messages inbox, holographic player card. */}
          <SocialLayer />
          {/* Universal health/shield/stamina bars (Merlin Dec 21):
              one HUD every realm, permanent upgrade pools. */}
          <VitalsHud />
          {/* World sounds off in worlds only (Merlin Dec 21):
              music + programs + holo-call voice keep their sound. */}
          <WorldSoundGuard />
          {/* Universal controls (Dec 21): fullscreen is the default
              state of every realm — no FULL/minimize button. */}
          <UniversalRealmShell />
          {/* Hunters (Dec 25): the Ice Dragon PvP hunt and the
              Omega Fury Sentinel dragons navigate to the user
              in any realm — root-mounted so no world hides them. */}
          <HunterOverlay />
        </RadioProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
