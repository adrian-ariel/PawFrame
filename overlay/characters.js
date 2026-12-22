// Character definitions for Anime Stream Overlay
// Procedural canvas-drawn characters (no external assets required).
// Each character has identity colors/accessories and animation hooks.

const CHARACTERS = {
  iggy: {
    id: 'iggy',
    name: 'Iggy',
    series: 'Stardust Crusaders',
    type: 'dog',
    palette: {
      body: '#e8e8ef', body2: '#cfcfd8', outline: '#2b2b35',
      ear: '#2a2a33', nose: '#1a1a1f', eye: '#2a2a33',
      collar: '#4aa3ff', accent: '#ff4a6e', tongue: '#ff8aa0'
    },
    defaultScale: 1,
    personality: { chaseCursor: true, sleepy: true, bouncy: true }
  },
  jotaro: {
    id: 'jotaro', name: 'Jotaro Kujo', series: 'Stardust Crusaders', type: 'human',
    palette: {
      skin: '#f2c9a5', hair: '#1b1b22', hat: '#1f2a44', coat: '#1a1a22',
      coat2: '#2f2f3a', shirt: '#2a2a2a', chain: '#d4af37', accent: '#7a5cff', outline: '#141418', pants: '#2a2a33', shoes: '#3a2a22'
    },
    accessory: 'cap', defaultScale: 1, personality: { stoic: true }
  },
  jonathan: {
    id: 'jonathan', name: 'Jonathan Joestar', series: 'Phantom Blood', type: 'human',
    palette: {
      skin: '#f0c8a0', hair: '#2a1a5e', hat: '#6b4b2a', coat: '#3b5ea8',
      coat2: '#2a447a', shirt: '#f5f0e6', chain: '#d4af37', accent: '#7ec8ff', outline: '#1a1420', pants: '#5a4632', shoes: '#3a2a1a'
    },
    accessory: 'none', defaultScale: 1.05, personality: { noble: true }
  },
  joseph: {
    id: 'joseph', name: 'Joseph Joestar', series: 'Battle Tendency', type: 'human',
    palette: {
      skin: '#f2c9a5', hair: '#6a4a2a', hat: '#7a5a2a', coat: '#6aa86a',
      coat2: '#4c7d4c', shirt: '#f0e6d2', chain: '#d4af37', accent: '#ffcc66', outline: '#1a1612', pants: '#7a6242', shoes: '#4a3a2a'
    },
    accessory: 'headband', defaultScale: 1, personality: { goofy: true }
  },
  josuke: {
    id: 'josuke', name: 'Josuke Higashikata', series: 'Diamond is Unbreakable', type: 'human',
    palette: {
      skin: '#f2c9a5', hair: '#2a1a4e', hat: '#2a1a4e', coat: '#3a2a7a',
      coat2: '#5a3aa0', shirt: '#f6d54a', chain: '#f0c040', accent: '#ff5fa2', outline: '#1a1420', pants: '#2a2a44', shoes: '#2a1a2a'
    },
    accessory: 'pompadour', defaultScale: 1, personality: { cool: true }
  },
  giorno: {
    id: 'giorno', name: 'Giorno Giovanna', series: 'Golden Wind', type: 'human',
    palette: {
      skin: '#f2c9a5', hair: '#f2d35c', hat: '#f2d35c', coat: '#d94a8a',
      coat2: '#b83a72', shirt: '#1a1a2a', chain: '#5ad0ff', accent: '#7dff9a', outline: '#1a1420', pants: '#2a2440', shoes: '#3a2a44'
    },
    accessory: 'curls', defaultScale: 1, personality: { fabulous: true }
  },
  jolyne: {
    id: 'jolyne', name: 'Jolyne Cujoh', series: 'Stone Ocean', type: 'human',
    palette: {
      skin: '#f0c8a5', hair: '#7ad36a', hat: '#2a4a7a', coat: '#2f6fb0',
      coat2: '#245a90', shirt: '#e8eef8', chain: '#8ad0ff', accent: '#7dff9a', outline: '#141820', pants: '#2a4a7a', shoes: '#2a2a3a'
    },
    accessory: 'braid', defaultScale: 1, personality: { fierce: true }
  },
  johnny: {
    id: 'johnny', name: 'Johnny Joestar', series: 'Steel Ball Run', type: 'human',
    palette: {
      skin: '#f2c9a5', hair: '#7ab8ff', hat: '#7ac8ff', coat: '#5aa0e8',
      coat2: '#3f7fc0', shirt: '#f2d7c0', chain: '#d4af37', accent: '#ff7ab8', outline: '#141a22', pants: '#4a6a9a', shoes: '#3a3a4a'
    },
    accessory: 'beanie', defaultScale: 0.95, personality: { determined: true }
  },
  gappy: {
    id: 'gappy', name: 'Josuke (Gappy)', series: 'JoJolion', type: 'human',
    palette: {
      skin: '#f2c9a5', hair: '#2a2a5a', hat: '#1f2a55', coat: '#3a4aa8',
      coat2: '#2a3a88', shirt: '#f0f0f0', chain: '#d4af37', accent: '#7ad0ff', outline: '#141420', pants: '#2f3a6a', shoes: '#2a2a3a'
    },
    accessory: 'sailor', defaultScale: 1, personality: { curious: true }
  },
  dio: {
    id: 'dio', name: 'DIO', series: 'Phantom Blood / Stardust Crusaders', type: 'human',
    palette: {
      skin: '#f0d0b0', hair: '#f2d06a', hat: '#f2d06a', coat: '#d4a020',
      coat2: '#a87810', shirt: '#2a6a3a', chain: '#7dff7a', accent: '#ff4a4a', outline: '#1a140a', pants: '#5a8a3a', shoes: '#3a2a1a'
    },
    accessory: 'dio', defaultScale: 1.02, personality: { menacing: true }
  }
};

const CHARACTER_LIST = Object.values(CHARACTERS);
window.ASO_CHARACTERS = CHARACTERS;
window.ASO_CHARACTER_LIST = CHARACTER_LIST;
