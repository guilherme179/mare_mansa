/** Senhas, sessões e códigos. Nada disto é guardado de forma que dê para ler de volta. */
import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';

const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const derive = (secret: string, salt: Buffer): Promise<Buffer> =>
  new Promise((resolve, reject) => scrypt(secret.normalize('NFKC'), salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key))));

export async function hashSecret(secret: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}.${(await derive(secret, salt)).toString('base64url')}`;
}

/** Quando a conta não existe, gasta o mesmo tempo: a demora não revela quais nomes estão em uso. */
const NOBODY = `${Buffer.alloc(16).toString('base64url')}.${Buffer.alloc(32).toString('base64url')}`;

export async function checkSecret(secret: string, stored: string | undefined): Promise<boolean> {
  const [salt, key] = (stored ?? NOBODY).split('.').map((part) => Buffer.from(part, 'base64url')) as [Buffer, Buffer];
  const same = timingSafeEqual(await derive(secret, salt), key);
  return same && stored !== undefined;
}

export const newToken = (): string => randomBytes(32).toString('base64url');
/** O banco guarda só o resumo da sessão. */
export const tokenKey = (token: string): string => createHash('sha256').update(token).digest('base64url');

/** Sem letras e números que se confundem. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const letters = (n: number): string => Array.from({ length: n }, () => LETTERS[randomInt(LETTERS.length)]).join('');
export const newFriendCode = (): string => letters(8);
export const newRecovery = (): string => [letters(5), letters(5), letters(5), letters(5)].join(' ');
export const cleanCode = (code: string): string => code.toUpperCase().replace(/[^A-Z0-9]/g, '');
