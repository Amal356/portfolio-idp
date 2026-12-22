'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { creerApp } = require('../src/app');

const app = creerApp({ jetonAdmin: 'jeton-de-test' });
const valide = { nom: 'Lina', email: 'lina@example.com', message: 'Bonjour, belle plateforme !' };

test('les sondes Kubernetes repondent', async () => {
  await request(app).get('/health').expect(200, { status: 'ok' });
  await request(app).get('/ready').expect(200, { status: 'ready' });
});

test('le profil et les projets sont exposes', async () => {
  const profil = await request(app).get('/api/profil').expect(200);
  assert.ok(profil.body.nom);
  const projets = await request(app).get('/api/projets').expect(200);
  assert.ok(projets.body.length > 0);
});

test('un message invalide est refuse champ par champ', async () => {
  const res = await request(app).post('/api/contact').send({ nom: 'A', email: 'x', message: 'court' }).expect(400);
  assert.deepEqual(Object.keys(res.body.erreurs).sort(), ['email', 'message', 'nom']);
});

test('les messages exigent le jeton administrateur', async () => {
  await request(app).post('/api/contact').send(valide).expect(201);
  await request(app).get('/api/messages').expect(401);
  await request(app).get('/api/messages').set('Authorization', 'Bearer mauvais').expect(401);
  const res = await request(app).get('/api/messages').set('Authorization', 'Bearer jeton-de-test').expect(200);
  assert.equal(res.body[0].nom, 'Lina');
});

test('sans jeton configure, l\'acces est toujours refuse', async () => {
  await request(creerApp({ jetonAdmin: '' })).get('/api/messages').set('Authorization', 'Bearer ').expect(401);
});

test('un JSON mal forme donne 400, une route inconnue 404', async () => {
  await request(app).post('/api/contact').set('Content-Type', 'application/json').send('{').expect(400);
  await request(app).get('/nulle-part').expect(404);
});

test('les metriques suivent les routes', async () => {
  const res = await request(app).get('/metrics').expect(200);
  assert.match(res.text, /http_request_duration_seconds_count\{method="GET",route="\/api\/profil",status="200"\}/);
});
