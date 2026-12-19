// Olympus B2B — page content data (pure, no side effects).

export const SERVICES = [
  {
    id: 'web-builds',
    label: 'Web Builds',
    title: 'Custom Web Builds',
    body: 'Fast, hand-built websites and web apps. No page-builder templates — clean code, real performance, and a design that fits your business instead of the other way around.',
  },
  {
    id: '3d-experiences',
    label: '3D Experiences',
    title: 'Interactive 3D Experiences',
    body: 'Product viewers, virtual tours, and immersive 3D scenes that run in a normal browser. Built to work on phones first, desktops second, with fallbacks when the hardware can’t keep up.',
  },
  {
    id: 'automation',
    label: 'Automation',
    title: 'Automation & Tooling',
    body: 'The boring work your team does by hand, turned into software. Data pipelines, internal dashboards, reporting tools — built small, tested, and handed over with documentation.',
  },
  {
    id: 'commerce',
    label: 'Commerce',
    title: 'Commerce & Checkout',
    body: 'Storefronts and paid listings with honest server-side pricing. Card payments through Stripe with verified webhooks — no fake checkouts, no broken payment buttons.',
  },
  {
    id: 'security',
    label: 'Security',
    title: 'Security Hardening',
    body: 'Audits of existing sites: telemetry junk removed, leaked keys rotated, rate limiting and bot filtering added. Defensive security only — monitoring and hardening, nothing offensive.',
  },
  {
    id: 'consulting',
    label: 'Consulting',
    title: 'Technical Consulting',
    body: 'Straight answers about what to build, what to skip, and what your current stack is actually costing you. No jargon, no upsell — an honest read of where you stand.',
  },
];

export const PROCESS = [
  {
    step: 1,
    title: 'First conversation',
    body: 'You describe what you need in plain language. I ask questions until I actually understand the problem — no sales call, no pitch deck.',
  },
  {
    step: 2,
    title: 'Written scope',
    body: 'You get a short written plan: what gets built, what it costs, how long it takes, and what’s explicitly out of scope. If it’s not in the plan, you don’t pay for it.',
  },
  {
    step: 3,
    title: 'Build in the open',
    body: 'You see working versions as they’re built, not a big reveal at the end. Feedback goes in early, while changes are still cheap.',
  },
  {
    step: 4,
    title: 'Testing & handover',
    body: 'Everything is tested before it ships — including on real phones. You get the code, the docs, and a walkthrough of how it all works.',
  },
  {
    step: 5,
    title: 'Support after launch',
    body: 'Things break. When they do, there’s someone to call. Support terms are agreed up front, in writing, with response times you can hold me to.',
  },
];

export const FAQS = [
  {
    q: 'How much does a project cost?',
    a: 'Plain numbers, in Canadian dollars: starter sites $750–$1,500, business sites and apps $2,500–$5,000, custom 3D and commerce quoted, care plans $49–$149 a month, consulting $75 an hour. Monthly payment plans are fine. You get a fixed written quote before any work begins — no hourly meter running in the dark.',
  },
  {
    q: 'How long does a typical build take?',
    a: 'A focused marketing site: two to four weeks. A web app with real functionality: six to twelve weeks. These are honest estimates based on one developer doing the work properly, not agency timelines padded with meetings.',
  },
  {
    q: 'Do you use templates or page builders?',
    a: 'No. Everything is hand-built. That means it loads faster, breaks less, and can be changed without fighting a theme’s assumptions. You own the code when we’re done.',
  },
  {
    q: 'Who owns the work when it’s finished?',
    a: 'You do. Full source code, documentation, and credentials transfer at final payment. No lock-in, no ransom hosting, no “proprietary platform” you can’t leave.',
  },
  {
    q: 'Can you take over or fix an existing project?',
    a: 'Yes — that’s a common engagement. I start with an audit: what’s working, what’s broken, what’s a security risk. Then we agree on what’s worth fixing versus rebuilding.',
  },
  {
    q: 'How do we start?',
    a: 'Fill in the inquiry form below. It composes on your device, then the Send orb opens your own mail app addressed to olympiannexus@gmail.com — nothing is sent until you press send there. I’ll reply within two business days.',
  },
];

// Friendlier pricing Merlin approved Dec 19, 2026. CAD throughout.
// No checkout here — inquiry form below, fixed written quote first.
export const PRICING = [
  {
    id: 'starter',
    orb: 'starter-orb',
    label: 'Starter',
    price: '$750–$1,500',
    unit: 'CAD, one-time',
    body: 'A clean, fast website for a small business: your pages, your contact details, built by hand and easy to change later.',
  },
  {
    id: 'business',
    orb: 'business-orb',
    label: 'Business',
    price: '$2,500–$5,000',
    unit: 'CAD, one-time',
    body: 'A fuller site or web app: bookings, accounts, dashboards, automation — the working parts your business actually runs on.',
  },
  {
    id: 'custom',
    orb: 'custom-orb',
    label: 'Custom / 3D / Commerce',
    price: 'Quoted',
    unit: 'CAD, fixed in writing',
    body: 'Interactive 3D, storefronts and checkout, or something nobody has built before. Scoped first, then one fixed number.',
  },
  {
    id: 'care',
    orb: 'care-orb',
    label: 'Care & Consulting',
    price: '$49–$149/mo · $75/hr',
    unit: 'CAD',
    body: 'Care plans keep your site updated, backed up and watched. Consulting is straight answers by the hour, no upsell.',
  },
];

export const PRICING_TERMS = [
  'Monthly payment plans are welcome — spread it out, no penalty.',
  'Fixed written quote before work begins. Deposit, then milestones.',
  'You own the code when it is done. No lock-in, no ransom hosting.',
];

// Proof is Olympus itself — this site. Real places, tap and walk in.
export const SHOWCASE = [
  { id: 'concourse', label: 'Concourse', href: '/?concourse=1', body: 'The portal hall that opens every Olympus program.' },
  { id: 'new-york-city', label: 'New York', href: '/new-york-city', body: 'A walkable mirror of the city — subway, traffic, landmarks.' },
  { id: 'paris', label: 'Paris', href: '/paris', body: 'Haussmann boulevards, métro, catacombs, the Eiffel Tower.' },
  { id: 'store', label: 'Store', href: '/store', body: 'Commerce with server-side pricing and verified payments.' },
  { id: 'music', label: 'Music', href: '/music', body: 'Every streaming service and your own library in one place.' },
  { id: 'alexandria', label: 'Alexandria', href: '/alexandria', body: 'A publishing house: write, publish, sell, keep 97%.' },
  { id: 'ares', label: 'ARES', href: '/ares', body: 'The agent defence system watching over Olympus.' },
  { id: 'agora', label: 'Agora', href: '/agora', body: 'The social square: posts, people, friends, market stalls.' },
];
