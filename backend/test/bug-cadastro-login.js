#!/usr/bin/env node

/**
 * Script para reproduzir o bug: criar conta + login
 * Uso: npm run test:bug-cadastro
 */

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const os = require('os');

// Setup do banco de dados de teste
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

let server;
let base;

async function req(metodo, url, { cookie, body } = {}) {
  const res = await fetch(base + url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  const texto = await res.text();
  return { status: res.status, json: texto ? JSON.parse(texto) : null, cookie: setCookie ? setCookie.split(';')[0] : null };
}

test('BUG: Aluno cria conta mas não consegue fazer login', async () => {
  // Setup
  await seed(db);
  
  return new Promise((resolve, reject) => {
    server = app.listen(0, async () => {
      try {
        const endereco = server.address();
        base = `http://127.0.0.1:${endereco.port}/api`;

        const email = `bug-test-${Date.now()}@example.com`;
        const senha = 'TesteSenha123';
        const turmas = await req('GET', '/public/turmas');
        
        assert.ok(turmas.json.length > 0, 'Deve haver turmas disponíveis');
        const turmaId = turmas.json[0].id;

        // Passo 1: Criar conta
        console.log('1️⃣ Criando conta...');
        const cadastro = await req('POST', '/auth/senha/aluno/cadastro', {
          body: {
            nome: 'Aluno de Teste',
            email,
            dataNascimento: '2007-01-01',
            turmaId,
            senha,
          }
        });

        assert.strictEqual(cadastro.status, 201, `Status deve ser 201, recebeu ${cadastro.status}: ${cadastro.json?.erro}`);
        console.log('   ✅ Conta criada com sucesso');

        // Verificar banco de dados
        const usuario = await db('usuarios').where({ email }).first();
        assert.ok(usuario, 'Usuário deve existir no BD');
        assert.ok(usuario.senha_hash, 'Senha hash deve estar preenchida no BD');
        console.log('   ✅ Senha foi salva no banco de dados');

        // Passo 2: Tentar fazer login
        console.log('\n2️⃣ Tentando fazer login...');
        const login = await req('POST', '/auth/senha/login', {
          body: { email, senha }
        });

        assert.strictEqual(login.status, 200, `Status deve ser 200, recebeu ${login.status}: ${login.json?.erro}`);
        assert.ok(login.json.usuario, 'Deve retornar usuário');
        assert.strictEqual(login.json.usuario.email, email, 'Email deve corresponder');
        console.log('   ✅ Login foi bem-sucedido');
        console.log('\n✅ TEST PASSOU: Aluno consegue criar conta e fazer login');

        resolve();
      } catch (err) {
        console.error('\n❌ TEST FALHOU:' , err.message);
        reject(err);
      } finally {
        server.close();
        await db.destroy();
      }
    });
  });
});
