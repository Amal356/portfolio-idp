'use strict';
const client = require('@prometheus-io/client');

const registre = new client.Registry();
client.collectDefaultMetrics({ register: registre });

const duree = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duree des requetes HTTP en secondes',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
  registers: [registre],
});

function mesurer(req, res, next) {
  const fin = duree.startTimer();
  res.on('finish', () => {
    // La route declaree, pas l'URL : sinon chaque URL creerait une serie
    const route = req.route ? req.route.path : 'inconnue';
    if (route !== '/metrics') fin({ method: req.method, route, status: res.statusCode });
  });
  next();
}

module.exports = { registre, mesurer };
