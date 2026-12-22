export type Profil = {
  nom: string;
  titre: string;
  presentation: string;
  competences: { domaine: string; outils: string[] }[];
};
export type Projet = { id: string; titre: string; resume: string; outils: string[] };
export type Info = { service: string; version: string; pod: string; noeud: string };

export const urlBackend = () => process.env.BACKEND_URL ?? 'http://localhost:4000';

/** Lit le backend ; renvoie null s'il est injoignable, pour que la page s'affiche quand meme. */
export async function lire<T>(chemin: string): Promise<T | null> {
  try {
    const rep = await fetch(`${urlBackend()}${chemin}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    return rep.ok ? ((await rep.json()) as T) : null;
  } catch {
    return null;
  }
}
