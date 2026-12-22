import { afterEach, expect, test, vi } from 'vitest';
import { lire, urlBackend } from '@/lib/api';
import { POST } from '@/app/api/contact/route';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('utilise BACKEND_URL', () => {
  vi.stubEnv('BACKEND_URL', 'http://portfolio-backend:4000');
  expect(urlBackend()).toBe('http://portfolio-backend:4000');
});

test('lire renvoie les donnees du backend', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ nom: 'Amal' })));
  expect(await lire('/api/profil')).toEqual({ nom: 'Amal' });
});

test('lire renvoie null si le backend echoue ou est injoignable', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })));
  expect(await lire('/x')).toBeNull();
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('ECONNREFUSED'); }));
  expect(await lire('/x')).toBeNull();
});

const requete = () => new Request('http://local/api/contact', { method: 'POST', body: '{}' });

test('contact transmet la reponse du backend, erreurs comprises', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ erreurs: { nom: 'x' } }, { status: 400 })));
  const rep = await POST(requete());
  expect(rep.status).toBe(400);
  expect(await rep.json()).toEqual({ erreurs: { nom: 'x' } });
});

test('contact repond 502 si le backend est injoignable', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('ECONNREFUSED'); }));
  expect((await POST(requete())).status).toBe(502);
});
