const adjectives = [
  'Silent', 'Cosmic', 'Mystic', 'Shadow', 'Crystal',
  'Velvet', 'Arctic', 'Ember', 'Lunar', 'Neon',
  'Phantom', 'Rustic', 'Solar', 'Thunder', 'Violet',
  'Amber', 'Crimson', 'Digital', 'Frost', 'Golden',
  'Ivory', 'Jade', 'Obsidian', 'Pearl', 'Sapphire',
  'Stellar', 'Zen', 'Onyx', 'Cobalt', 'Azure',
];

const nouns = [
  'Panda', 'Owl', 'Fox', 'Wolf', 'Hawk',
  'Tiger', 'Bear', 'Eagle', 'Raven', 'Falcon',
  'Dolphin', 'Phoenix', 'Dragon', 'Lynx', 'Viper',
  'Otter', 'Crane', 'Mantis', 'Panther', 'Sphinx',
  'Cobra', 'Jaguar', 'Heron', 'Gazelle', 'Ibex',
  'Kodiak', 'Osprey', 'Puma', 'Quetzal', 'Wren',
];

export function generateRandomName(): string {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 100);
  return `${adj}${noun}${num}`;
}
