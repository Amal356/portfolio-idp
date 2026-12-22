import os from 'node:os';
import { Contact } from './composants/Contact';
import { lire, type Info, type Profil, type Projet } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const [profil, projets, info] = await Promise.all([
    lire<Profil>('/api/profil'),
    lire<Projet[]>('/api/projets'),
    lire<Info>('/api/info'),
  ]);

  return (
    <>
      <header className="entete">
        <p className="titre-metier">{profil?.titre ?? 'Portfolio'}</p>
        <h1>{profil?.nom ?? 'Portfolio'}</h1>
        <p className="presentation">
          {profil?.presentation ?? 'Les informations sont momentanément indisponibles. Réessayez dans un instant.'}
        </p>
        <nav aria-label="Sections">
          <a href="#projets">Projets</a>
          <a href="#competences">Compétences</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <main>
        <section id="projets">
          <h2>Projets</h2>
          {projets ? (
            <ul className="projets">
              {projets.map((p) => (
                <li key={p.id}>
                  <h3>{p.titre}</h3>
                  <p>{p.resume}</p>
                  <p className="outils">{p.outils.join(', ')}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p>Impossible de charger les projets pour le moment.</p>
          )}
        </section>

        {profil && (
          <section id="competences">
            <h2>Compétences</h2>
            <dl className="competences">
              {profil.competences.map((c) => (
                <div key={c.domaine}>
                  <dt>{c.domaine}</dt>
                  <dd>{c.outils.join(', ')}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section id="contact">
          <h2>Contact</h2>
          <Contact />
        </section>
      </main>

      <footer>
        <h2>Cette page, en direct</h2>
        <dl className="direct">
          <div>
            <dt>Frontend</dt>
            <dd>{process.env.APP_VERSION ?? 'dev'}, pod {os.hostname()}</dd>
          </div>
          <div>
            <dt>Backend</dt>
            <dd>{info ? `${info.version}, pod ${info.pod}, nœud ${info.noeud}` : 'injoignable'}</dd>
          </div>
        </dl>
      </footer>
    </>
  );
}
