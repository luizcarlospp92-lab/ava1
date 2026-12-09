'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { createApp } = require('../../src/app');

let dir;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ava1-api-logs-'));
  process.env.LOG_DIR = dir;
});

afterEach(() => {
  delete process.env.LOG_DIR;
  jest.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

const lerLog = (arquivo) => {
  const caminho = path.join(dir, arquivo);
  if (!fs.existsSync(caminho)) return [];
  return fs.readFileSync(caminho, 'utf-8').trim().split('\n').map((l) => JSON.parse(l));
};

describe('GET /api/health', () => {
  test('responde 200 com status ok', async () => {
    const res = await request(createApp()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('POST /api/saudacao', () => {
  test('retorna saudação e tempo de preparo para nome válido', async () => {
    const res = await request(createApp()).post('/api/saudacao').send({ nome: 'Ana' });
    expect(res.status).toBe(200);
    expect(res.body.mensagem).toBe('Salve, Ana! Senta ai, e tome um cafézin.');
    expect(res.body.tempo).toMatch(/^[1-3] minuto\(s\)$/);
  });

  test.each([{ nome: '   ' }, {}, { nome: 123 }])('retorna 400 para %p', async (corpo) => {
    const res = await request(createApp()).post('/api/saudacao').send(corpo);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ erro: 'O nome é obrigatório.' });
  });

  test('retorna 400 quando não há corpo', async () => {
    const res = await request(createApp()).post('/api/saudacao');
    expect(res.status).toBe(400);
  });

  test('nome inválido gera log de aviso', async () => {
    await request(createApp()).post('/api/saudacao').send({ nome: '' });
    expect(lerLog('app.log').some((e) => e.message === 'nome inválido na saudação')).toBe(true);
  });
});

describe('integração com o contador /api/coffee', () => {
  test('a aplicação completa expõe o contador', async () => {
    const app = createApp();
    await request(app).post('/api/coffee').send({ cups: 2 });
    const res = await request(app).get('/api/coffee');
    expect(res.body).toEqual({ count: 2 });
  });
});

describe('tratamento de erros e logs', () => {
  test('rota inexistente devolve 404 em JSON e registra aviso', async () => {
    const res = await request(createApp()).get('/api/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ erro: 'Rota não encontrada.' });
    expect(lerLog('app.log').some((e) => e.level === 'warn' && e.message === 'rota não encontrada')).toBe(true);
  });

  test('JSON malformado devolve 400 sem vazar detalhes internos', async () => {
    const res = await request(createApp())
      .post('/api/saudacao')
      .set('Content-Type', 'application/json')
      .send('{nome: invalido');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ erro: 'JSON inválido.' });
    expect(lerLog('error.log')).toHaveLength(0);
  });

  test('erro inesperado devolve 500 genérico e grava stack em error.log', async () => {
    jest.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('falha simulada');
    });

    const res = await request(createApp()).post('/api/saudacao').send({ nome: 'Ana' });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ erro: 'Erro interno do servidor.' });
    expect(JSON.stringify(res.body)).not.toContain('falha simulada');

    const [registro] = lerLog('error.log');
    expect(registro.level).toBe('error');
    expect(registro.message).toBe('erro interno do servidor');
    expect(registro.erro).toBe('falha simulada');
    expect(registro.stack).toContain('falha simulada');
    expect(registro.url).toBe('/api/saudacao');
  });

  test('toda requisição concluída é registrada com status e duração', async () => {
    await request(createApp()).get('/api/health');
    const evento = lerLog('app.log').find((e) => e.message === 'requisição concluída');
    expect(evento).toMatchObject({ method: 'GET', url: '/api/health', status: 200 });
    expect(typeof evento.duracaoMs).toBe('number');
  });
});
