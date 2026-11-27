#!/usr/bin/env node

/**
 * Script para simular o fluxo completo:
 * 1. Criar uma conta de aluno com email e senha
 * 2. Tentar fazer login com aquela conta
 */

const app = require('../src/server');
const db = require('../src/config/database');
const seed = require('../database/seed');

async function testarFluxo() {
  const base = 'http://localhost:3000/api';
  const email = `teste.${Date.now()}@example.com`;
  const senha = 'TesteSenh@123';
  
  console.log('\n📋 Fluxo de Criação e Login de Aluno\n');
  console.log(`Email: ${email}`);
  console.log(`Senha: ${senha}\n`);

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

  try {
    // Obter turmas disponíveis
    console.log('1️⃣ Buscando turmas disponíveis...');
    const turmasResp = await req('GET', '/public/turmas');
    if (turmasResp.status !== 200) {
      throw new Error('Erro ao buscar turmas: ' + (turmasResp.data?.erro || turmasResp.error));
    }
    const turma = turmasResp.data[0];
    console.log(`   ✅ Turma encontrada: ${turma.nome}`);

    // Criar conta
    console.log('\n2️⃣ Criando conta de aluno...');
    const cadastroResp = await req('POST', '/auth/senha/aluno/cadastro', {
      nome: 'Teste Aluno',
      email: email,
      dataNascimento: '2007-01-01',
      turmaId: turma.id,
      senha: senha,
    });
    
    console.log(`   Status: ${cadastroResp.status}`);
    console.log(`   Mensagem: ${cadastroResp.data?.mensagem || cadastroResp.data?.erro}`);
    
    if (cadastroResp.status !== 201) {
      throw new Error('Erro ao criar conta: ' + JSON.stringify(cadastroResp.data));
    }

    // Verificar banco de dados
    console.log('\n3️⃣ Verificando dados no banco de dados...');
    const usuarioDb = await db('usuarios').where({ email }).first();
    console.log(`   ID: ${usuarioDb.id}`);
    console.log(`   Ativo: ${usuarioDb.ativo}`);
    console.log(`   Senha hash: ${usuarioDb.senha_hash ? '✅ Presente' : '❌ AUSENTE'}`);
    console.log(`   Hash: ${usuarioDb.senha_hash?.substring(0, 50)}...`);

    if (!usuarioDb.senha_hash) {
      throw new Error('❌ PROBLEMA ENCONTRADO: Senha não foi salva no banco de dados!');
    }

    // Tentar fazer login
    console.log('\n4️⃣ Tentando fazer login...');
    const loginResp = await req('POST', '/auth/senha/login', {
      email: email,
      senha: senha,
    });
    
    console.log(`   Status: ${loginResp.status}`);
    console.log(`   Mensagem: ${loginResp.data?.usuario ? '✅ Login bem-sucedido!' : loginResp.data?.erro}`);
    
    if (loginResp.status === 200) {
      console.log(`   Usuário: ${loginResp.data.usuario.nome}`);
      console.log(`   Role: ${loginResp.data.usuario.role}`);
      console.log(`\n✅ FLUXO COMPLETO FUNCIONANDO!`);
    } else {
      throw new Error('❌ Login falhou: ' + JSON.stringify(loginResp.data));
    }

  } catch (err) {
    console.error(`\n❌ Erro: ${err.message}`);
    process.exit(1);
  } finally {
    await db.destroy();
  }
}

// Iniciar servidor e rodar teste
let server;
setTimeout(async () => {
  try {
    server = app.listen(3000, async () => {
      console.log('Servidor iniciado...\n');
      await testarFluxo();
      process.exit(0);
    });
  } catch (err) {
    console.error('Erro ao iniciar:', err);
    process.exit(1);
  }
}, 100);
