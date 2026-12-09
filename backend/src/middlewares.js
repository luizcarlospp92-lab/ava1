'use strict';

const logger = require('./logger');

/** Registra cada requisição concluída (método, rota, status e duração). */
function logRequisicoes(req, res, next) {
  const inicio = Date.now();
  res.on('finish', () => {
    logger.info('requisição concluída', {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duracaoMs: Date.now() - inicio
    });
  });
  next();
}

/** Rotas inexistentes -> 404 + log de aviso. */
function rotaNaoEncontrada(req, res) {
  logger.warn('rota não encontrada', { method: req.method, url: req.originalUrl });
  res.status(404).json({ erro: 'Rota não encontrada.' });
}

/**
* Tratador central de erros (precisa ter 4 parâmetros para o Express reconhecê-lo).
* - JSON malformado e outros erros do cliente (4xx): responde com o status e registra um aviso.
* - Qualquer outro erro: registra com stack trace e responde 500 sem vazar detalhes internos.
*/
// eslint-disable-next-line no-unused-vars
function tratadorDeErros(erro, req, res, next) {
  const status = erro.status || erro.statusCode || 500;

  if (status >= 400 && status < 500) {
    logger.warn('erro do cliente', {
      method: req.method,
      url: req.originalUrl,
      status,
      erro: erro.message
    });
    return res.status(status).json({
      erro: erro.type === 'entity.parse.failed' ? 'JSON inválido.' : 'Requisição inválida.'
    });
  }

  logger.error('erro interno do servidor', {
    method: req.method,
    url: req.originalUrl,
    ...logger.descreverErro(erro)
  });
  res.status(500).json({ erro: 'Erro interno do servidor.' });
}

module.exports = { logRequisicoes, rotaNaoEncontrada, tratadorDeErros };
