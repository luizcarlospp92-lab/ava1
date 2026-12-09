'use strict';

// Logger simples, sem dependências externas.
// - Formato: uma linha JSON por evento (fácil de ler, filtrar e enviar a ferramentas de log).
// - Níveis: info, warn, error.
// - Saída: console (stdout/stderr) e, se LOG_DIR estiver definido, arquivos em disco:
//     <LOG_DIR>/app.log   -> todos os níveis
//     <LOG_DIR>/error.log -> somente erros
const fs = require('fs');
const path = require('path');

function escreverArquivo(arquivo, linha) {
  const dir = process.env.LOG_DIR;
  if (!dir) return;
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, arquivo), linha + '\n');
  } catch (erro) {
    // O logger nunca pode derrubar a aplicação
    console.error('Falha ao gravar log em arquivo:', erro.message);
  }
}

function registrar(nivel, mensagem, meta = {}) {
  const linha = JSON.stringify({
    timestamp: new Date().toISOString(),
    level: nivel,
    message: mensagem,
    ...meta
  });

  // Durante os testes o console fica em silêncio para não poluir a saída
  if (process.env.NODE_ENV !== 'test') {
    (nivel === 'error' ? console.error : console.log)(linha);
  }

  escreverArquivo('app.log', linha);
  if (nivel === 'error') {
    escreverArquivo('error.log', linha);
  }
}

/** Converte um objeto Error em campos serializáveis. */
function descreverErro(erro) {
  return { erro: erro.message, stack: erro.stack };
}

module.exports = {
  info: (mensagem, meta) => registrar('info', mensagem, meta),
  warn: (mensagem, meta) => registrar('warn', mensagem, meta),
  error: (mensagem, meta) => registrar('error', mensagem, meta),
  descreverErro
};
