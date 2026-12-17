// lib/seo-routes.js — per-route SEO data for routes that are NOT god-menu
// satellites (satellites are covered by programMetadata in lib/seo.js).
//
// Pure data, no imports — safe to import from node tests. Every description
// is grounded in the page file itself (its heading or its own file comment);
// nothing is invented. Titles are unique across the whole site (the test
// asserts this against the satellite titles too).
//
// Classification:
//   PUBLIC static  — full metadata + sitemap entry.
//   PUBLIC dynamic — full metadata with the real id in the canonical, no
//     sitemap entry (ids cannot be enumerated), indexable.
//   NOINDEX        — account-scoped / transactional pages: metadata with
//     robots noindex, no sitemap entry.
//   OWNER_ONLY     — owner/internal pages: NO public description at all,
//     robots noindex + robots.txt Disallow + out of the sitemap.

export const OWNER_ONLY = [
  'ares',
  'ares/prison',
  'agent-engine',
  'agent-forge',
  'miles-vault',
  'console',
  'ad-spaces',
  'admin/bug-reports',
  'affiliates/admin',
  'wallet/admin',
  'babel/vault',
];

export const NOINDEX_ROUTES = [
  'agora/new',
  'u/[username]/edit',
  'persymphony/tickets/[id]/enter',
  'persymphony/tickets/create',
  'persymphony/tickets/success',
  'persymphony/tickets/dashboard',
  'trifold/studio',
  'oracle/mine',
  'oracle/review',
  'battleship/profile',
  'oasis/profile',
  'world-engine/settings',
  'world-engine/credits',
];

// Non-satellite routes with full metadata. `sitemap: false` for dynamic
// routes (their canonical carries the real id) and for noindex routes.
export const ROUTE_SEO = {
  // --- public static worlds & places ---
  aaru: { title: 'Aaru', description: 'The Field of Reeds — green fields, calm water, and the sun that never sets.', sitemap: true },
  'babel/district': { title: 'Babel — The District', description: 'The tower district at street level — walk, drive, take missions, and mind the wanted stars. The vault door waits at the tower base.', sitemap: true },
  'colosseum/accord': { title: 'The Accord', description: 'What the Colosseum is, what it stores, and its promise: no payments, no gambling.', sitemap: true },
  creator: { title: 'Creator Studio', description: 'Your worlds and your earnings — manage what you have built on Olympus.', sitemap: true },
  'crocodile-swamp': { title: 'Crocodile Swamp', description: "Don't feed the wildlife. See who got eaten and who survived.", sitemap: true },
  ar: { title: 'Olympus AR', description: 'Every realm that can stand in your room — Earth 2 dinosaurs, Monsterverse titans, Blade Runner neon rain and more, at true room scale.', sitemap: true },
  'ar/[realm]': { title: 'Realm AR', description: 'A realm standing in your room through your phone camera, at true room scale.', sitemap: false },
  'earth-2/ar': { title: 'Earth 2 AR', description: 'Dinosaurs and your parcel standing in your room through your phone camera.', sitemap: true },
  'monsterverse/ar': { title: 'Monsterverse AR', description: 'Titans in your room — Hollow Earth comes up to visit through your phone camera.', sitemap: true },
  'hollow-earth/ar': { title: 'Hollow Earth AR', description: 'Titans in your room — Hollow Earth comes up to visit through your phone camera.', sitemap: true },
  'blade-runner/ar': { title: 'Blade Runner AR', description: 'Neon rain and a spinner hovering over your floor through your phone camera.', sitemap: true },
  'dream-engine/ar': { title: 'Dream Engine AR', description: 'The magic window — gyro AR that puts dream objects into your view on your phone.', sitemap: true },
  'earth-2': { title: 'Earth 2', description: 'Monsters, wild dinos, real weather, and land you can own — walk the planet and make a parcel your home.', sitemap: true },
  'earth-walk': { title: 'Earth — On Foot', description: 'Walk on Earth, on foot. Sign in to step in.', sitemap: true },
  elysium: { title: 'Elysium', description: 'The Greek heaven — white marble, still water, and the fountain that never runs dry.', sitemap: true },
  heaven: { title: 'Heaven', description: 'White and gold — clouds, light, and the gates of pearl.', sitemap: true },
  'land-of-the-dead': { title: 'Land of the Dead', description: 'The underworld beneath the realms, where the fallen are sent.', sitemap: true },
  'maya-sky': { title: 'Maya Sky', description: 'The sky above the Maya world — corn, stars, and the sun at noon.', sitemap: true },
  molly: { title: 'Molly', description: 'Meet Molly — talk to her and explore Olympus with a guide.', sitemap: true },
  'muse-referral': { title: 'Muse Referral', description: 'Your personal AI agent — join with a referral code and we both get 1 billion tokens.', sitemap: true },
  oblivion: { title: 'Oblivion', description: 'Oblivion has not begun. Earth still stands — keep mapping while the wait counts down.', sitemap: true },
  privacy: { title: 'Privacy Policy', description: 'How Olympus handles your data — what Google sign-in sees, what is stored, and how to reach us.', sitemap: true },
  svarga: { title: 'Svarga', description: "Indra's heaven — gardens, lotus lakes, and the golden mountain.", sitemap: true },
  takamagahara: { title: 'Takamagahara', description: "The High Plain of Heaven — Amaterasu's realm of clouds and light.", sitemap: true },
  tiangong: { title: 'Tiangong', description: 'The Celestial Palace — jade terraces, peach gardens, and the Silver River.', sitemap: true },
  'tir-na-nog': { title: 'Tír na nÓg', description: 'The Land of Youth — green fields, eternal spring, and white horses.', sitemap: true },
  tlalocan: { title: 'Tlalocan', description: "Tlaloc's paradise — rain, green water, and flowers that never fade.", sitemap: true },
  'training-ground': { title: 'Training Ground', description: 'A safe pocket space outside every realm — practice the powers of the rings you own.', sitemap: true },
  'trifold/archive': { title: 'Trifold Archive', description: 'Every issue: the real paper, the fictional worst, the fictional best.', sitemap: true },
  'trifold/welcome': { title: 'Trifold — You’re In', description: 'Your trial has started. A new issue lands every week — real, ruin, radiant.', sitemap: true },
  valhalla: { title: 'Valhalla', description: 'The great hall — feasting, warriors, and golden light.', sitemap: true },
  vyraj: { title: 'Vyraj', description: 'The Slavic paradise garden — birds, blossom, and endless spring.', sitemap: true },
  'alexandria/artifact': { title: 'Alexandria — Read a Book', description: 'Open a book from the Alexandria library and read it.', sitemap: true },
  'agora/people': { title: 'People of the Town Square', description: 'Every traveler with a profile. Tap a name to visit theirs.', sitemap: true },
  'persymphony/tickets': { title: 'PerSymphony Tickets', description: 'Browse tickets for PerSymphony shows.', sitemap: true },
  // --- world-engine builder tools ---
  'world-engine/architect': { title: 'World Engine Architect', description: 'Design the layout of your world — terrain, places, and structures in the builder.', sitemap: true },
  'world-engine/characters': { title: 'World Engine Characters', description: 'Browse and place characters in the worlds you build.', sitemap: true },
  'world-engine/dashboard': { title: 'World Engine Dashboard', description: 'Choose a builder. Manual controls are free; AI generation costs Aether credits.', sitemap: true },
  'world-engine/engine': { title: 'World Engine', description: 'Live 3D canvas — walk through the worlds you generate.', sitemap: true },
  'world-engine/objects': { title: 'World Engine Objects', description: 'Browse and place objects in the worlds you build.', sitemap: true },
  'world-engine/studio': { title: 'Hologram Studio', description: 'Design glowing text holograms, preview them in live 3D, and export them as 3D-ready schemas.', sitemap: true },
  'world-engine/uplink': { title: 'World Engine Uplink', description: 'A forge sector for building your worlds.', sitemap: true },
  'world-engine/vehicles': { title: 'World Engine Vehicles', description: 'Browse and place vehicles in the worlds you build.', sitemap: true },
  'world-engine/weapons': { title: 'World Engine Weapons — The Forge', description: 'The forge — browse and commission weapons for your worlds.', sitemap: true },
  'saber-forge': { title: 'Lightsaber Forge', description: 'Build your own lightsaber — hilt, crystal, blade colour and length — and carry it in your backpack into every realm.', sitemap: true },
  'world-engine/weather': { title: 'World Engine Weather', description: 'Set the weather in the worlds you build.', sitemap: true },
  // --- public dynamic routes (canonical carries the real id; no sitemap) ---
  'agora/post/[id]': { title: 'Agora Post', description: 'A post from the Town Square on Olympus.', sitemap: false, dynamic: 'id' },
  'agora/profile/[id]': { title: 'Agora Profile', description: "A traveler's profile from the Town Square.", sitemap: false, dynamic: 'id' },
  'communiverse/world/[id]': { title: 'Communiverse World', description: 'A world made by an Olympus traveler.', sitemap: false, dynamic: 'id' },
  'keepsake/view/[id]': { title: 'View Keepsake', description: 'A keepsake shared from Olympus.', sitemap: false, dynamic: 'id' },
  'persymphony/performers/[id]': { title: 'PerSymphony Performer', description: 'A performer on PerSymphony.', sitemap: false, dynamic: 'id' },
  'persymphony/tickets/[id]': { title: 'PerSymphony Ticket', description: 'A ticket for a PerSymphony show.', sitemap: false, dynamic: 'id' },
  'store/creator/[userId]': { title: 'Creator Store', description: "A creator's store on Olympus.", sitemap: false, dynamic: 'userId' },
  'trifold/issues/[id]': { title: 'Trifold Issue', description: 'An issue of Trifold — the real story, plus a fully negative and a fully positive fictional edition.', sitemap: false, dynamic: 'id' },
  // --- noindex routes (account-scoped / transactional) ---
  'agora/new': { title: 'New Post', description: 'Write a post for the Town Square.', sitemap: false, noindex: true },
  'u/[username]/edit': { title: 'Edit Profile', description: 'Edit your Olympus profile.', sitemap: false, noindex: true, dynamic: 'username' },
  'persymphony/tickets/[id]/enter': { title: 'Enter With Your Ticket', description: 'Provide your ticket number to enter a PerSymphony show.', sitemap: false, noindex: true, dynamic: 'id' },
  'persymphony/tickets/create': { title: 'Sell Tickets', description: 'Sell tickets for your PerSymphony show.', sitemap: false, noindex: true },
  'persymphony/tickets/success': { title: 'Tickets Issued', description: 'Your tickets are being issued.', sitemap: false, noindex: true },
  'persymphony/tickets/dashboard': { title: 'Performer Dashboard', description: 'Manage your PerSymphony shows and tickets.', sitemap: false, noindex: true },
  'trifold/studio': { title: 'Trifold Studio', description: 'Write and lay out Trifold issues.', sitemap: false, noindex: true },
  'oracle/mine': { title: 'My Oracle Requests', description: 'Your Oracle requests.', sitemap: false, noindex: true },
  'oracle/review': { title: 'Oracle Review Queue', description: 'The Oracle review queue.', sitemap: false, noindex: true },
  'battleship/profile': { title: 'Battleship Command Profile', description: 'Your Battleship command profile.', sitemap: false, noindex: true },
  'oasis/profile': { title: 'Oasis Profile', description: 'Your Oasis identity — one callsign across every arena.', sitemap: false, noindex: true },
  'world-engine/settings': { title: 'World Engine Settings', description: 'Your World Engine settings.', sitemap: false, noindex: true },
  'world-engine/credits': { title: 'Aether Credits', description: 'Your Aether credits for AI generation.', sitemap: false, noindex: true },
  'babel/vault': { title: 'Babel Vault', description: "The Babel vault moved to Miles' planet.", sitemap: false, noindex: true },
};

// Routes that are unambiguously games (sports, board/table, arcade, racing,
// combat) — the only routes that get VideoGame JSON-LD, with a genre each.
// Worlds, tools, shops, and social pages are NOT games and get no schema.
export const VIDEO_GAME_GENRES = {
  hockey: 'Sports',
  soccer: 'Sports',
  tennis: 'Sports',
  'table-tennis': 'Sports',
  volleyball: 'Sports',
  basketball: 'Sports',
  'beer-pong': 'Sports',
  dodgeball: 'Sports',
  quidditch: 'Sports',
  chess: 'Board Game',
  battleship: 'Board Game',
  monopoly: 'Board Game',
  'air-hockey': 'Arcade',
  tetrus: 'Arcade',
  'omega-pinball': 'Arcade',
  'merry-go-round': 'Arcade',
  'water-slide': 'Arcade',
  'run-it-straight': 'Arcade',
  'hall-of-mirrors': 'Arcade',
  'attractions-complex': 'Arcade',
  'neon-racer': 'Racing',
  'raptor-rush': 'Racing',
  'omega-500': 'Racing',
  rollercoaster: 'Racing',
  luge: 'Racing',
  'checker-tracks': 'Racing',
  enyo: 'Combat',
  kombat: 'Combat',
  colosseum: 'Combat',
};
