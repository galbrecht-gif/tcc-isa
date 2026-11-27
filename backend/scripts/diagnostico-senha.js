#!/usr/bin/env node

/**
 * Script de diagnóstico para verificar problema de login de aluno
 * Uso: node scripts/diagnostico-senha.js <email>
 */

const db = require('../src/config/database');
const { verificarSenha, hashSenha } = require('../src/services/passwordService');

async function diagnosticar(email) {
  if (!email) {
    console.error('❌ Uso: node scripts/diagnostico-senha.js <email>');
    process.exit(1);
  }

  console.log(`\n🔍 Diagnosticando login para: ${email}\n`);

  try {
    // Buscar usuário
    const usuario = await db('usuarios').where({ email: email.toLowerCase() }).first();
    
    if (!usuario) {
      console.log('❌ Usuário não encontrado no banco de dados');
      process.exit(1);
    }

    console.log('✅ Usuário encontrado');
    console.log(`   ID: ${usuario.id}`);
    console.log(`   Nome: ${usuario.nome}`);
    console.log(`   Role: ${usuario.role}`);
    console.log(`   Ativo: ${usuario.ativo}`);
    console.log(`   Deve trocar senha: ${usuario.deve_trocar_senha}`);
    console.log(`   Senha hash: ${usuario.senha_hash ? '✅ Presente' : '❌ AUSENTE'}`);

    if (!usuario.ativo) {
      console.log('\n❌ PROBLEMA: Usuário está inativo!');
    }

    if (!usuario.senha_hash) {
      console.log('\n❌ PROBLEMA: Usuário não tem senha hash! A senha não foi salva.');
      console.log('   Solução: O usuário precisa definir a senha via /auth/senha/aluno/codigo');
      process.exit(1);
    }

    // Teste de verificação de senha
    const senhaTest = 'Senha123Test';
    console.log(`\n🧪 Testando sistema de hashing com senha: "${senhaTest}"`);
    
    const hashTeste = await hashSenha(senhaTest);
    console.log(`   Hash gerado: ${hashTeste.substring(0, 50)}...`);
    
    const verificacao = await verificarSenha(senhaTest, hashTeste);
    console.log(`   Verificação: ${verificacao ? '✅ Funciona' : '❌ Falha'}`);

    // Verificar hash existente
    console.log(`\n🔑 Verificando hash armazenado no banco...`);
    console.log(`   Hash no BD: ${usuario.senha_hash.substring(0, 50)}...`);
    
    // Testar senha incorreta
    const senhaErrada = 'SenhaErrada123';
    const verifyErrada = await verificarSenha(senhaErrada, usuario.senha_hash);
    console.log(`   Verificação com senha errada: ${verifyErrada ? '⚠️ Aceitou (BUG!)' : '✅ Rejeitou (correto)'}`);

    console.log('\n📊 Status: Usuário pronto para login');
    console.log('   Se ainda assim o login falhar, verifique:');
    console.log('   1. Se o cliente está enviando o email correto');
    console.log('   2. Se o banco de dados está sendo consultado corretamente');
    console.log('   3. Os logs da aplicação para erros específicos\n');

  } catch (err) {
    console.error('❌ Erro ao diagnosticar:', err.message);
    process.exit(1);
  } finally {
    await db.destroy();
  }
}

diagnosticar(process.argv[2]);
