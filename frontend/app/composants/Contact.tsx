'use client';
import { useState, type FormEvent } from 'react';

type Erreurs = Partial<Record<'nom' | 'email' | 'message', string>>;
type Etat = 'saisie' | 'envoi' | 'envoye' | 'echec';

export function Contact() {
  const [etat, setEtat] = useState<Etat>('saisie');
  const [erreurs, setErreurs] = useState<Erreurs>({});

  async function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulaire = e.currentTarget;
    setEtat('envoi');
    setErreurs({});
    try {
      const rep = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(formulaire))),
      });
      if (rep.status === 400) {
        setErreurs((await rep.json()).erreurs ?? {});
        setEtat('saisie');
      } else if (rep.ok) {
        formulaire.reset();
        setEtat('envoye');
      } else {
        setEtat('echec');
      }
    } catch {
      setEtat('echec');
    }
  }

  const champ = (nom: keyof Erreurs) => ({
    id: nom,
    name: nom,
    'aria-invalid': Boolean(erreurs[nom]),
    'aria-describedby': erreurs[nom] ? `${nom}-erreur` : undefined,
  });
  const erreur = (nom: keyof Erreurs) =>
    erreurs[nom] && <span id={`${nom}-erreur`} className="erreur">{erreurs[nom]}</span>;

  return (
    <form onSubmit={envoyer} noValidate>
      <label htmlFor="nom">Nom</label>
      <input {...champ('nom')} autoComplete="name" />
      {erreur('nom')}
      <label htmlFor="email">E-mail</label>
      <input {...champ('email')} type="email" autoComplete="email" />
      {erreur('email')}
      <label htmlFor="message">Message</label>
      <textarea {...champ('message')} rows={5} />
      {erreur('message')}
      <button disabled={etat === 'envoi'}>{etat === 'envoi' ? 'Envoi…' : 'Envoyer le message'}</button>
      <p role="status">
        {etat === 'envoye' && 'Message envoyé, merci.'}
        {etat === 'echec' && 'Le message n’est pas parti. Réessayez dans un instant.'}
      </p>
    </form>
  );
}
