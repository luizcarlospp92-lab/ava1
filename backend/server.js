// backend/server.js
const { createApp } = require('./src/app');
const logger = require('./src/logger');

const PORT = process.env.PORT || 3000;

// Erros que escapam de qualquer tratamento: registrar e encerrar de forma controlada.
// (Docker/Kubernetes reiniciam o processo automaticamente.)
process.on('uncaughtException', (erro) => {
  logger.error('uncaughtException', logger.descreverErro(erro));
  process.exit(1);
});
process.on('unhandledRejection', (motivo) => {
  const erro = motivo instanceof Error ? motivo : new Error(String(motivo));
  logger.error('unhandledRejection', logger.descreverErro(erro));
  process.exit(1);
});

// Inicia o servidor
createApp().listen(PORT, () => {
  logger.info('servidor iniciado', { porta: Number(PORT), url: `http://localhost:${PORT}` });
});
