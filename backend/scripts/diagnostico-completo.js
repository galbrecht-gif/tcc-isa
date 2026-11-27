#!/usr/bin/env node

/**
 * DIAGNÓSTICO COMPLETO: Problema de Login pós-Cadastro
 * 
 * Este script ajuda a identificar por que o aluno não consegue fazer login
 * depois de criar uma conta.
 * 
 * Situação: Aluno cria conta → Recebe "Conta criada com sucesso" 
 *          Aluno tenta login → Recebe "E-mail ou senha incorretos"
 * 
 * Causas possíveis:
 * 1. Senha não foi salva no banco de dados
 * 2. Email está sendo armazenado/comparado de forma diferente
 * 3. Usuário está marcado como inativo
 * 4. Hash da senha está corrompido
 * 5. Problema de encoding de caracteres especiais
 */

const db = require('../src/config/database');
const { verificarSenha } = require('../src/services/passwordService');

async function analisarProblema() {
  console.log('\n╔════════════════════════════════════════════════════════╗');
  console.log('║   DIAGNÓSTICO: PROBLEMA DE LOGIN PÓS-CADASTRO         ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  if (process.argv.length < 3) {
    console.log('❌ Erro: Email não fornecido');
    console.log('\nUso: node scripts/diagnostico-completo.js "email@example.com"\n');
    process.exit(1);
  }

  const emailBusca = process.argv[2].toLowerCase().trim();
  
  console.log(`🔍 Analisando usuário: ${emailBusca}\n`);

  try {
    // 1. Buscar usuário exatamente como o backend busca
    console.log('1️⃣ Buscando usuário no banco de dados...');
    const usuario = await db('usuarios')
      .whereRaw('lower(email) = ?', [emailBusca])
      .first();

    if (!usuario) {
      console.log('   ❌ Usuário NÃO encontrado no banco de dados');
      console.log('\n   📋 Usuários similares:');
      const similares = await db('usuarios')
        .where('role', 'aluno')
        .select('id', 'email', 'nome')
        .limit(5);
      
      if (similares.length === 0) {
        console.log('   Nenhum aluno cadastrado');
      } else {
        similares.forEach(u => console.log(`      - ${u.email} (${u.nome})`));
      }
      
      process.exit(1);
    }

    console.log('   ✅ Usuário encontrado\n');

    // 2. Análise dos dados do usuário
    console.log('2️⃣ Analisando dados do usuário...');
    console.log(`   ID: ${usuario.id}`);
    console.log(`   Email (BD): ${usuario.email}`);
    console.log(`   Email (procurado): ${emailBusca}`);
    console.log(`   Nome: ${usuario.nome}`);
    console.log(`   Role: ${usuario.role}`);
    console.log(`   Ativo: ${usuario.ativo} ${usuario.ativo ? '✅' : '❌ PROBLEMA: Usuário inativo'}`);
    console.log(`   Deve trocar senha: ${usuario.deve_trocar_senha}`);
    console.log(`   Possui senha_hash: ${usuario.senha_hash ? '✅ SIM' : '❌ NÃO - PROBLEMA!'}\n`);

    if (!usuario.ativo) {
      console.log('   ⚠️ PROBLEMA ENCONTRADO: Usuário está inativo!');
      console.log('   Solução: Ativar usuário no banco de dados\n');
      console.log('   SQL:');
      console.log(`   UPDATE usuarios SET ativo = 1 WHERE id = ${usuario.id};\n`);
    }

    if (!usuario.senha_hash) {
      console.log('   ⚠️ PROBLEMA ENCONTRADO: Usuário não tem senha!');
      console.log('   Solução: Usuário deve definir senha via /auth/senha/aluno/codigo\n');
      process.exit(1);
    }

    // 3. Teste de hash
    console.log('3️⃣ Analisando hash da senha...');
    const partes = usuario.senha_hash.split('$');
    const [metodo, salt, hash] = partes;
    
    console.log(`   Método: ${metodo || 'inválido'}`);
    console.log(`   Salt: ${salt ? salt.substring(0, 20) + '...' : 'inválido'}`);
    console.log(`   Hash: ${hash ? hash.substring(0, 20) + '...' : 'inválido'}`);
    
    const formatoValido = metodo === 'scrypt' && salt?.length === 32 && hash?.length === 128;
    console.log(`   Formato: ${formatoValido ? '✅ Válido' : '❌ Inválido - PROBLEMA!'}\n`);

    if (!formatoValido) {
      console.log('   ⚠️ PROBLEMA ENCONTRADO: Hash corrompido ou em formato inválido!');
      console.log('   Valor do hash:');
      console.log(`   ${usuario.senha_hash}\n`);
      process.exit(1);
    }

    // 4. Teste com senha de teste
    console.log('4️⃣ Testando sistema de verificação de senha...');
    const senhaTesteCorreta = 'TesteCorreta123';
    const { hashSenha } = require('../src/services/passwordService');
    const hashTeste = await hashSenha(senhaTesteCorreta);
    const verificacao = await verificarSenha(senhaTesteCorreta, hashTeste);
    
    console.log(`   Teste de hash: ${verificacao ? '✅ Funciona' : '❌ Falha'}\n`);

    if (!verificacao) {
      console.log('   ⚠️ PROBLEMA ENCONTRADO: Sistema de hash está com problemas!');
      console.log('   Contato o suporte técnico\n');
      process.exit(1);
    }

    // 5. Verificar se a senha armazenada tem um padrão
    console.log('5️⃣ Sugestões de debug...\n');
    
    console.log('   📝 Próximas ações para diagnosticar:');
    console.log(`   1. Tente fazer login via API diretamente:`);
    console.log(`      curl -X POST http://seu-servidor/api/auth/senha/login \\`);
    console.log(`        -H "Content-Type: application/json" \\`);
    console.log(`        -d '{"email": "${usuario.email}", "senha": "sua-senha-aqui"}'`);
    
    console.log(`\n   2. Verifique os logs do servidor em:');
    console.log(`      Render: Dashboard → App → Logs`);
    
    console.log(`\n   3. Ative o debug em produção (se possível):`);
    console.log(`      Adicione: DEBUG_SENHA=true`);
    console.log(`      Depois acesse: https://seu-dominio.com/api/debug/usuario/${usuario.email}`);

    console.log('\n✅ Usuário parece estar OK no banco de dados');
    console.log('   Se o login ainda não funciona, o problema pode estar em:');
    console.log('   - Envio de dados pelo frontend');
    console.log('   - Cache do navegador');
    console.log('   - Cookie/sessão expirada\n');

  } catch (err) {
    console.error('❌ Erro ao diagnosticar:', err.message);
    process.exit(1);
  } finally {
    await db.destroy();
  }
}

analisarProblema();
