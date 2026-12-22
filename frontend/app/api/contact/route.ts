import { urlBackend } from '@/lib/api';

// Le navigateur ne parle qu'au frontend : le backend n'a pas besoin d'etre public
export async function POST(req: Request) {
  try {
    const rep = await fetch(`${urlBackend()}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await req.text(),
      signal: AbortSignal.timeout(5000),
    });
    return Response.json(await rep.json(), { status: rep.status });
  } catch {
    return Response.json({ erreur: 'Service indisponible' }, { status: 502 });
  }
}
