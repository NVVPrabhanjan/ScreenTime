import crypto from 'crypto';

const SALT = process.env.HASH_SALT || 'screentime-default-salt-change-me';

export function hashAnonymousId(anonymousId: string): string {
  return crypto
    .createHash('sha256')
    .update(`${SALT}:${anonymousId}`)
    .digest('hex');
}
