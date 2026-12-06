// app/privacy/page.jsx — Privacy Policy for Olympus (Nexus Vortex).
//
// DRAFT (Dec 5, 2026) — written for the Google OAuth consent-screen
// verification (the "Google hasn't verified this app" warning on /music
// sign-in). AWAITING MERLIN'S APPROVAL before the push ships it.
// Plain words throughout: what the Google sign-in sees, what is stored,
// and how to reach us. Contact: olympiannexus@gmail.com.
//
// Server component — static text, no client JS needed.

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-dvh bg-[#0a0a10] text-white" style={{ fontFamily: 'system-ui, sans-serif' }}>
      <main className="max-w-xl mx-auto px-5 py-8">
        <h1 className="text-3xl font-black tracking-widest mb-1">PRIVACY POLICY</h1>
        <p className="text-white/50 text-sm mb-8">In plain English. Last updated December 2026.</p>

        <section className="mb-8">
          <h2 className="text-lg font-bold text-teal-300 mb-2">What Olympus is</h2>
          <p className="text-white/70 text-sm leading-relaxed">
            Olympus (also called Nexus Vortex) is a place to explore 3D worlds, play games, and
            keep your music in one place. This policy covers the whole site, including the Music
            program at olympusverse.com/music.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-bold text-teal-300 mb-2">What we collect</h2>
          <p className="text-white/70 text-sm leading-relaxed mb-2">
            Only what the site needs to work for you:
          </p>
          <ul className="text-white/70 text-sm leading-relaxed list-disc pl-5 space-y-1">
            <li>Your account: the email address from the sign-in you choose (for example, your Google account), kept by our sign-in provider, Supabase.</li>
            <li>Your music library: the songs and playlists you add, saved to your account so they follow you to any device you sign in on. A copy is also kept on your device as an offline cache.</li>
            <li>Files you add: songs you upload go to your own private storage bucket, or to a drive you connect (Google Drive or Dropbox) — your choice, each time.</li>
          </ul>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-bold text-teal-300 mb-2">Google sign-in — what it sees</h2>
          <p className="text-white/70 text-sm leading-relaxed mb-2">
            When you sign in with Google on the Music program, Google asks you to allow two
            things, each in its own step:
          </p>
          <ul className="text-white/70 text-sm leading-relaxed list-disc pl-5 space-y-1">
            <li><b>YouTube (read-only):</b> to read your liked songs and your playlists, so they can sync into your library. Read-only means the app can look, never change or delete anything on your YouTube account.</li>
            <li><b>Google Drive (your files only):</b> to find music files on your Drive that you choose to add, and to keep the ones you add in the app&rsquo;s folder. The app only touches files you open with it or put in that folder.</li>
          </ul>
          <p className="text-white/70 text-sm leading-relaxed mt-2">
            Signing in with Google is always your choice. You can use most of Music without it —
            searching and playing need no sign-in. You can take the permission back at any time
            from your Google account settings, under third-party access.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-bold text-teal-300 mb-2">What we store, and where</h2>
          <p className="text-white/70 text-sm leading-relaxed">
            Your account and library live with Supabase, our sign-in and storage provider. Your
            uploaded songs stream from your own private storage bucket through signed links —
            they are not public, and nothing is kept on your device unless you tap Download on
            a track for offline listening. We do not sell your data, we do not show ads based on
            it, and we do not share it with anyone except the providers needed to run the site
            (Supabase for accounts and storage, Google for the sign-in and music services you
            connect).
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-bold text-teal-300 mb-2">Your choices</h2>
          <p className="text-white/70 text-sm leading-relaxed">
            Disconnect a service any time from the Connections sheet in Music, or by removing
            the permission in that service&rsquo;s own account settings. To ask for your data
            or for your account to be deleted, write to the address below and say so — we will
            do it and confirm back.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-bold text-teal-300 mb-2">Contact</h2>
          <p className="text-white/70 text-sm leading-relaxed">
            Questions about this policy, or about your data: write to{' '}
            <a href="mailto:olympiannexus@gmail.com" className="text-teal-300 underline">olympiannexus@gmail.com</a>.
          </p>
        </section>
      </main>
    </div>
  );
}
