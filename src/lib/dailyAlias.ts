import crypto from 'crypto';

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

/**
 * Generates a daily rotating anonymous alias for a given user in a room.
 * The alias changes every 24 hours (based on YYYY-MM-DD date).
 */
export function getDailyAlias(hashedId: string, roomCode: string, dateStr: string): string {
  const hash = crypto
    .createHash('sha256')
    .update(`daily-alias:${hashedId}:${roomCode}:${dateStr}`)
    .digest('hex');

  // Convert slice of hash to numbers
  const adjIdx = parseInt(hash.substring(0, 4), 16) % adjectives.length;
  const nounIdx = parseInt(hash.substring(4, 8), 16) % nouns.length;
  const number = (parseInt(hash.substring(8, 12), 16) % 90) + 10; // 10 to 99

  return `${adjectives[adjIdx]}${nouns[nounIdx]}${number}`;
}
