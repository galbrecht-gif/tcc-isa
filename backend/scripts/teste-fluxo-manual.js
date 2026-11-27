#!/usr/bin/env node

/**
 * TESTE MANUAL: Validar que o fluxo de cadastro + login funciona
 * 
 * Este script simula exatamente o que um aluno faria:
 * 1. Criar uma conta
 * 2. Verificar no banco se a senha foi salva
 * 3. Tentar fazer login com aquela conta
 */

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

async function testaFluxo() {
  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║   TESTE MANUAL: Fluxo Cadastro → Login                 ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  const email = `teste-${Date.now()}@example.com`;
  const senha = 'SenhaTest@123';
  
  console.log('📋 Dados de teste:');
  console.log(`   Email: ${email}`);
  console.log(`   Senha: ${senha}\n`);

  await seed(db);

  const base = `http://127.0.0.1:3000/api`;
  
  async function req(metodo, url, body = null) {
    try {
      const res = await fetch(base + url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      const texto = await res.text();
      return { status: res.status, data: texto ? JSON.parse(texto) : null };
    } catch (err) {
      return { status: 0, error: err.message };
    }
  }

  return new Promise((resolve, reject) => {
    const server = app.listen(3000, async () => {
      try {
        // Passo 1: Obter turmas
        console.log('1️⃣ Obtendo turmas disponíveis...');
        const turmasRes = await req('GET', '/public/turmas');
        if (turmasRes.status !== 200) {
          throw new Error(`Erro ao buscar turmas: ${turmasRes.status}`);
        }
        const turmaId = turmasRes.data[0].id;
        console.log(`   ✅ Turma encontrada: ${turmasRes.data[0].nome}\n`);

        // Passo 2: Criar conta (exatamente como o frontend faz)
        console.log('2️⃣ Criando conta de aluno...');
        const corpoRegistro = {
          nome: 'Aluno de Teste Automático',
          email: email,
          dataNascimento: '2007-06-15',
          turmaId: turmaId,
          senha: senha,
        };
        
        const cadastroRes = await req('POST', '/auth/senha/aluno/cadastro', corpoRegistro);
        
        if (cadastroRes.status !== 201) {
          throw new Error(`Cadastro falhou: ${cadastroRes.status} - ${cadastroRes.data?.erro}`);
        }
        console.log(`   ✅ ${cadastroRes.data.mensagem}\n`);

        // Passo 3: Verificar banco de dados
        console.log('3️⃣ Verificando dados no banco de dados...');
        const usuarioDB = await db('usuarios').where({ email }).first();
        
        if (!usuarioDB) {
          throw new Error('❌ Usuário não foi criado no banco de dados!');
        }

        console.log(`   ID: ${usuarioDB.id}`);
        console.log(`   Email: ${usuarioDB.email}`);
        console.log(`   Ativo: ${usuarioDB.ativo ? '✅' : '❌'}`);
        console.log(`   Possui senha_hash: ${usuarioDB.senha_hash ? '✅ SIM' : '❌ NÃO - ERRO!'}\n`);

        if (!usuarioDB.ativo) {
          throw new Error('Usuário não está ativo!');
        }

        if (!usuarioDB.senha_hash) {
          throw new Error('Senha não foi salva no banco de dados!');
        }

        // Passo 4: Tentar fazer login
        console.log('4️⃣ Tentando fazer login...');
        const corpoLogin = {
          email: email,
          senha: senha,
        };
        
        const loginRes = await req('POST', '/auth/senha/login', corpoLogin);
        
        if (loginRes.status !== 200) {
          console.log(`   ❌ Login falhou: ${loginRes.status}`);
          console.log(`   Erro: ${loginRes.data?.erro}\n`);
          throw new Error(`Login retornou status ${loginRes.status}`);
        }

        console.log(`   ✅ Login bem-sucedido!`);
        console.log(`   Usuário: ${loginRes.data.usuario.nome}`);
        console.log(`   Email: ${loginRes.data.usuario.email}`);
        console.log(`   Role: ${loginRes.data.usuario.role}`);
        console.log(`   Home: ${loginRes.data.home}\n`);

        // Resultado final
        console.log('╔════════════════════════════════════════════════════════╗');
        console.log('║   ✅ TESTE PASSOU: Fluxo Completo Funcionando!        ║');
        console.log('╚════════════════════════════════════════════════════════╝\n');
        console.log('Resumo:');
        console.log(`  ✅ Conta criada com sucesso`);
        console.log(`  ✅ Senha foi salva no banco de dados`);
        console.log(`  ✅ Usuário consegue fazer login\n`);

        resolve(true);

      } catch (err) {
        console.error(`\n❌ TESTE FALHOU: ${err.message}\n`);
        reject(err);
      } finally {
        server.close();
        await db.destroy();
      }
    });
  });
}

testaFluxo()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
