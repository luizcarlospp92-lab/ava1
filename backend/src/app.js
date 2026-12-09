'use strict';

const express = require('express');
const { createCoffeeRouter } = require('./coffee/coffeeRouter');
const logger = require('./logger');
const { logRequisicoes, rotaNaoEncontrada, tratadorDeErros } = require('./middlewares');

/**
 * Cria a aplicação Express (sem abrir porta), o que permite testá-la com supertest.
 * O servidor propriamente dito é iniciado em server.js.
 */
function createApp() {
  const app = express();

  // Log de todas as requisições (antes das rotas)
  app.use(logRequisicoes);

  // Middleware para interpretar JSON e dados de formulário URL-encoded
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Habilita CORS (precisa vir ANTES das rotas)
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  // Health check (usado por Docker, Kubernetes e pela pipeline)
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });

  // Contador de cafés: GET, POST e DELETE em /api/coffee
  app.use('/api/coffee', createCoffeeRouter());

  // Rota de saudação (POST)
  app.post('/api/saudacao', (req, res) => {
    const { nome } = req.body || {};

    if (typeof nome !== 'string' || nome.trim() === '') {
      logger.warn('nome inválido na saudação', { nomeRecebido: nome });
      return res.status(400).json({ erro: 'O nome é obrigatório.' });
    }

    const saudacao = `Salve, ${nome}! Senta ai, e tome um cafézin.`;
    const tempoPreparo = Math.floor(Math.random() * 3) + 1; // 1 a 3 minutos

    res.json({
      mensagem: saudacao,
      tempo: `${tempoPreparo} minuto(s)`,
    });
  });

  // Sempre por último: 404 e tratador central de erros
  app.use(rotaNaoEncontrada);
  app.use(tratadorDeErros);

  return app;
}

module.exports = { createApp };
