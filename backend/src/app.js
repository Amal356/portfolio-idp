'use strict';
const os = require('node:os');
const { timingSafeEqual } = require('node:crypto');
const express = require('express');
const helmet = require('helmet');
const { registre, mesurer } = require('./metrics');
const profil = require('../data/profil.json');
const projets = require('../data/projets.json');

const MAX_MESSAGES = 100;

function jetonValide(recu, attendu) {
  const a = Buffer.from(recu || '');
  const b = Buffer.from(attendu || '');
  return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

function creerApp({ jetonAdmin = process.env.ADMIN_TOKEN } = {}) {
  const app = express();
  const messages = [];

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));
  app.use(mesurer);

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/ready', (_req, res) => res.json({ status: 'ready' }));
  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', registre.contentType).send(await registre.metrics());
  });

  app.get('/api/info', (_req, res) =>
    res.json({
      service: 'portfolio-backend',
      version: process.env.APP_VERSION || 'dev',
      pod: os.hostname(),
      noeud: process.env.NODE_NAME || 'local',
    }),
  );
  app.get('/api/profil', (_req, res) => res.json(profil));
  app.get('/api/projets', (_req, res) => res.json(projets));

  app.post('/api/contact', (req, res) => {
    const { nom, email, message } = req.body || {};
    const erreurs = {};
    if (typeof nom !== 'string' || nom.trim().length < 2 || nom.length > 100)
      erreurs.nom = 'Indiquez votre nom (2 à 100 caractères).';
    if (typeof email !== 'string' || email.length > 200 || !/^[^\s@]+@[^\s@]+$/.test(email))
      erreurs.email = 'Indiquez une adresse e-mail valide.';
    if (typeof message !== 'string' || message.trim().length < 10 || message.length > 2000)
      erreurs.message = 'Écrivez un message de 10 à 2000 caractères.';
    if (Object.keys(erreurs).length) return res.status(400).json({ erreurs });

    messages.push({ nom: nom.trim(), email, message: message.trim(), date: new Date().toISOString() });
    if (messages.length > MAX_MESSAGES) messages.shift();
    return res.status(201).json({ recu: true });
  });

  // Le jeton vient de Vault : il n'est jamais dans le code ni dans Git
  app.get('/api/messages', (req, res) => {
    const recu = (req.get('authorization') || '').replace(/^Bearer /, '');
    if (!jetonValide(recu, jetonAdmin)) return res.status(401).json({ erreur: 'Jeton invalide' });
    return res.json(messages);
  });

  app.use((_req, res) => res.status(404).json({ erreur: 'Route inconnue' }));
  app.use((err, _req, res, _next) => {
    const status = err.status >= 400 && err.status < 500 ? err.status : 500;
    if (status === 500) console.error(err);
    res.status(status).json({ erreur: status === 500 ? 'Erreur interne' : 'Requête invalide' });
  });
  return app;
}

module.exports = { creerApp };
