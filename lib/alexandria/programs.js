// lib/alexandria/programs.js
// Every program related to Alexandria, in the two sections Merlin
// sorted them into (Dec 24 2026 remaining-links artifact):
// Books, Writing & Publishing, and Learning & Knowledge.
// The /alexandria page renders this register as its program
// directory, so all of them are reachable from the Alexandria
// link itself. `action` says how the page opens each one:
//   here   - you are already in it (the library shelves below)
//   studio - the Publisher Studio pane inside Alexandria
//   route  - leave for that program's own route
export const ALEXANDRIA_PROGRAM_GROUPS = [
  {
    id: 'books',
    title: 'Books, Writing & Publishing',
    programs: [
      { name: 'Alexandria Library', route: '/alexandria', action: 'here', blurb: 'Browse stories and books — the shelves below.' },
      { name: 'Manuscript Forge', route: '/manuscript-forge', action: 'route', blurb: 'Shape your words into a manuscript ready to share.' },
      { name: 'Publisher Studio', route: '/publisher-studio', action: 'studio', blurb: 'Write, publish, and share your books with readers.' },
      { name: 'Nexus Codex', route: '/nexus-codex', action: 'route', blurb: 'The great book of Olympus — stories, lore, and knowledge.' },
      { name: 'Journal', route: '/journal', action: 'route', blurb: 'Write your thoughts down and keep your story safe.' },
      { name: 'Notepad', route: '/notepad', action: 'route', blurb: 'Thoughts, plans, and ideas in one simple place.' },
      { name: 'Nv2 Video Library', route: '/nv2-video-library', action: 'route', blurb: 'Browse the video library and find something to watch.' },
      { name: 'Hitchhikers Guide', route: '/hitchhikers-guide', action: 'route', blurb: 'A guide for travellers finding their way.' },
      { name: 'The Survivors Playbook', route: '/playbook', action: 'route', blurb: 'Merlin’s finished book, free in the Alexandria reader.' },
    ],
  },
  {
    id: 'learning',
    title: 'Learning & Knowledge',
    programs: [
      { name: 'Education', route: '/education', action: 'route', blurb: 'Lessons and ideas for every curious mind.' },
      { name: 'Olympian Education', route: '/olympian-education', action: 'route', blurb: 'Learn new skills and grow at your own pace.' },
      { name: 'Languages', route: '/languages', action: 'route', blurb: 'Learn new words and hear voices from around the world.' },
      { name: 'Museum', route: '/museum', action: 'route', blurb: 'Quiet halls of treasures, stories, and wonders.' },
    ],
  },
];

export const ALEXANDRIA_PROGRAMS = ALEXANDRIA_PROGRAM_GROUPS.flatMap((g) => g.programs);
