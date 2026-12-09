const fs = require('fs');
const os = require('os');
const path = require('path');
const logger = require('../../src/logger');

let dir;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ava1-logs-'));
  process.env.LOG_DIR = dir;
});

afterEach(() => {
  delete process.env.LOG_DIR;
  fs.rmSync(dir, { recursive: true, force: true });
});

const lerLinhas = (arquivo) =>
  fs.readFileSync(path.join(dir, arquivo), 'utf-8').trim().split('\n').map((l) => JSON.parse(l));

describe('logger', () => {
  test('grava eventos em app.log como JSON com timestamp, level e message', () => {
    logger.info('olá', { chave: 'valor' });

    const [evento] = lerLinhas('app.log');
    expect(evento.level).toBe('info');
    expect(evento.message).toBe('olá');
    expect(evento.chave).toBe('valor');
    expect(new Date(evento.timestamp).toString()).not.toBe('Invalid Date');
  });

  test('erros vão para app.log e error.log; avisos e infos só para app.log', () => {
    logger.info('info');
    logger.warn('aviso');
    logger.error('falha');

    expect(lerLinhas('app.log')).toHaveLength(3);
    const erros = lerLinhas('error.log');
    expect(erros).toHaveLength(1);
    expect(erros[0].message).toBe('falha');
  });

  test('descreverErro devolve mensagem e stack', () => {
    const info = logger.descreverErro(new Error('boom'));
    expect(info.erro).toBe('boom');
    expect(info.stack).toContain('Error: boom');
  });

  test('sem LOG_DIR não cria arquivos', () => {
    delete process.env.LOG_DIR;
    logger.error('sem arquivo');
    expect(fs.readdirSync(dir)).toHaveLength(0);
  });

  test('não derruba a aplicação se não conseguir gravar o arquivo', () => {
    // LOG_DIR aponta para um arquivo existente: mkdir/append falham
    const arquivo = path.join(dir, 'ocupado');
    fs.writeFileSync(arquivo, 'x');
    process.env.LOG_DIR = arquivo;

    const espiao = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => logger.error('falha')).not.toThrow();
    expect(espiao).toHaveBeenCalled();
    espiao.mockRestore();
  });

  test('fora do ambiente de teste escreve no console (erro em console.error)', () => {
    const antes = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const err = jest.spyOn(console, 'error').mockImplementation(() => {});
    const out = jest.spyOn(console, 'log').mockImplementation(() => {});

    logger.error('e');
    logger.info('i');

    expect(err).toHaveBeenCalledTimes(1);
    expect(out).toHaveBeenCalledTimes(1);
    err.mockRestore();
    out.mockRestore();
    process.env.NODE_ENV = antes;
  });
});
