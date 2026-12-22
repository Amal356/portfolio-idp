'use strict';
const { creerApp } = require('./app');

const port = Number(process.env.PORT) || 4000;
const serveur = creerApp().listen(port, () => {
  console.log(JSON.stringify({ niveau: 'info', message: 'API demarree', port }));
});

// Kubernetes envoie SIGTERM : on termine les requetes en cours avant de sortir
process.once('SIGTERM', () => {
  serveur.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
});
