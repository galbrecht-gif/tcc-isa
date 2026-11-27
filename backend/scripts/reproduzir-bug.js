#!/usr/bin/env node

/**
 * Teste para reproduzir o bug exato:
 * 1. Enviar dados de cadastro exatamente como o frontend envia
 * 2. Verificar se a senha é salva corretamente
 * 3. Tentar fazer login com a mesma senha
 * 4. Debugar cada passo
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
const { verificarSenha } = require('../src/services/passwordService');

async function testar() {
  console.log('\n📋 TESTE: Reproduzir fluxo exato de cadastro + login\n');

  const email = `teste-reproduz-${Date.now()}@example.com`;
  const senha = 'MinhaSenh@123'; // Senha com caracteres especiais
  
  console.log(`Email: ${email}`);
  console.log(`Senha: ${senha}\n`);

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
        console.log('1️⃣ Obtendo turmas...');
        const turmasRes = await req('GET', '/public/turmas');
        if (turmasRes.status !== 200) {
          throw new Error(`Erro ao buscar turmas: ${turmasRes.status}`);
        }
        const turmaId = turmasRes.data[0].id;
        console.log(`   ✅ Turma: ${turmasRes.data[0].nome}\n`);

        // Passo 2: Criar conta
        console.log('2️⃣ Criando conta de aluno...');
        const corpoRegistro = {
          nome: 'Teste Reprodução',
          email: email,
          dataNascimento: '2007-05-15',
          turmaId: turmaId,
          senha: senha,
        };
        console.log(`   Body enviado: ${JSON.stringify(corpoRegistro)}`);
        
        const cadastroRes = await req('POST', '/auth/senha/aluno/cadastro', corpoRegistro);
        console.log(`   Status: ${cadastroRes.status}`);
        console.log(`   Resposta: ${cadastroRes.data?.mensagem || cadastroRes.data?.erro}\n`);
        
        if (cadastroRes.status !== 201) {
          throw new Error(`Cadastro falhou: ${cadastroRes.status} - ${cadastroRes.data?.erro}`);
        }

        // Passo 3: Verificar banco de dados
        console.log('3️⃣ Verificando dados no banco...');
        const usuarioDB = await db('usuarios').where({ email }).first();
        
        if (!usuarioDB) {
          throw new Error('❌ PROBLEMA: Usuário não foi criado no banco de dados!');
        }

        console.log(`   ID: ${usuarioDB.id}`);
        console.log(`   Email: ${usuarioDB.email}`);
        console.log(`   Ativo: ${usuarioDB.ativo}`);
        console.log(`   Possui senha_hash: ${usuarioDB.senha_hash ? '✅ SIM' : '❌ NÃO'}`);
        
        if (!usuarioDB.senha_hash) {
          throw new Error('❌ PROBLEMA: Senha não foi salva no banco de dados!');
        }
        
        // Teste de verificação de senha
        console.log('\n4️⃣ Testando verificação de senha no banco...');
        const verificacao = await verificarSenha(senha, usuarioDB.senha_hash);
        console.log(`   Senha atual (${senha}): ${verificacao ? '✅ Válida' : '❌ INVÁLIDA'}`);
        
        if (!verificacao) {
          console.log('\n   ⚠️ ENCONTRADO O PROBLEMA!');
          console.log(`   Hash no BD: ${usuarioDB.senha_hash.substring(0, 50)}...`);
          console.log(`   A senha armazenada não corresponde à senha fornecida.`);
        }

        // Passo 4: Tentar fazer login
        console.log('\n5️⃣ Tentando fazer login...');
        const corpoLogin = {
          email: email,
          senha: senha,
        };
        console.log(`   Body enviado: ${JSON.stringify(corpoLogin)}`);
        
        const loginRes = await req('POST', '/auth/senha/login', corpoLogin);
        console.log(`   Status: ${loginRes.status}`);
        
        if (loginRes.status === 200) {
          console.log(`   ✅ Login bem-sucedido!`);
          console.log(`   Usuário: ${loginRes.data.usuario.nome}`);
          console.log('\n✅ TESTE PASSOU: Fluxo funciona normalmente');
        } else {
          console.log(`   ❌ Login falhou`);
          console.log(`   Erro: ${loginRes.data?.erro}`);
          
          // Teste adicional: tentar senha errada
          console.log('\n6️⃣ Teste adicional: Tentar senha errada...');
          const loginErrado = await req('POST', '/auth/senha/login', {
            email: email,
            senha: 'SenhaErrada123',
          });
          console.log(`   Status: ${loginErrado.status}`);
          console.log(`   Erro: ${loginErrado.data?.erro}`);
          
          if (loginRes.status === loginErrado.status) {
            console.log('\n   ⚠️ PROBLEMA ENCONTRADO!');
            console.log('   Rejeita tanto a senha correta quanto a errada');
            console.log('   Causa provável: Usuário não está ativo ou não tem senha_hash');
          }
        }

        resolve();
      } catch (err) {
        console.error(`\n❌ Erro: ${err.message}`);
        reject(err);
      } finally {
        server.close();
        await db.destroy();
      }
    });
  });
}

testar()
  .then(() => {
    console.log('\n✅ Teste completado');
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n❌ Erro fatal:', err);
    process.exit(1);
  });
