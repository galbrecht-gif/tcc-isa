#!/usr/bin/env node

/**
 * TESTE SIMPLES: Validar fluxo cadastro + login
 * Integrado com o test runner do Node
 */

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const os = require('os');

// Setup
const dbFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tcc-')), 'test.sqlite');
process.env.DB_FILENAME = dbFile;
process.env.DB_CLIENT = 'better-sqlite3';
process.env.DATABASE_URL = '';
process.env.SMTP_HOST = '';
process.env.DEMO_MODE = 'true';
process.env.NODE_ENV = 'test';

const app = require('../src/server');
const seed = require('../database/seed');
const db = require('../src/config/database');

test('✅ TESTE MANUAL: Aluno cria conta e consegue fazer login', async (t) => {
  await seed(db);

  const base = `http://127.0.0.1:3000/api`;
  const email = `teste-manual-${Date.now()}@example.com`;
  const senha = 'SenhaTest@123';

  async function req(metodo, url, body = null) {
    const res = await fetch(base + url, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const texto = await res.text();
    return { status: res.status, data: texto ? JSON.parse(texto) : null };
  }

  return new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      try {
        const endereco = server.address();
        const baseLocal = `http://127.0.0.1:${endereco.port}/api`;

        // Obter turmas
        const turmasRes = await fetch(`${baseLocal}/public/turmas`).then(r => r.json());
        assert.ok(turmasRes.length > 0, 'Deve ter turmas');

        // Criar conta
        const cadastroRes = await fetch(`${baseLocal}/auth/senha/aluno/cadastro`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nome: 'Teste Manual',
            email,
            dataNascimento: '2007-01-01',
            turmaId: turmasRes[0].id,
            senha,
          }),
        }).then(r => r.json()).then(r => ({
          status: r.mensagem ? 201 : 400,
          data: r
        }));

        assert.strictEqual(cadastroRes.status, 201, `Cadastro deve retornar 201, recebeu ${cadastroRes.status}`);

        // Verificar banco
        const usuario = await db('usuarios').where({ email }).first();
        assert.ok(usuario, 'Usuário deve estar no banco');
        assert.ok(usuario.senha_hash, 'Deve ter senha_hash');

        // Fazer login
        const loginRes = await fetch(`${baseLocal}/auth/senha/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, senha }),
        }).then(r => r.json()).then(r => ({
          status: r.usuario ? 200 : 401,
          data: r
        }));

        assert.strictEqual(loginRes.status, 200, `Login deve retornar 200, recebeu ${loginRes.status}`);
        assert.strictEqual(loginRes.data.usuario.email, email);

        resolve();
      } catch (err) {
        reject(err);
      } finally {
        server.close();
        await db.destroy();
      }
    });
  });
});
