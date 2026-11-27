#!/usr/bin/env node

/**
 * Script simples para testar:
 * 1. Validar senha
 * 2. Fazer hash da senha
 * 3. Verificar se o hash está correto
 */

const { hashSenha, verificarSenha, validarSenha } = require('../src/services/passwordService');

async function testar() {
  console.log('\n🔑 Teste de Hashing de Senha\n');

  const senhaOriginal = 'MinhaSenh@123';
  
  try {
    // Passo 1: Validar
    console.log('1️⃣ Validando senha...');
    validarSenha(senhaOriginal);
    console.log('   ✅ Senha válida\n');

    // Passo 2: Fazer hash
    console.log('2️⃣ Fazendo hash da senha...');
    const hash = await hashSenha(senhaOriginal);
    console.log(`   ✅ Hash gerado: ${hash.substring(0, 60)}...\n`);

    // Passo 3: Verificar com senha correta
    console.log('3️⃣ Verificando com senha correta...');
    const verifyCorreta = await verificarSenha(senhaOriginal, hash);
    console.log(`   ${verifyCorreta ? '✅' : '❌'} Resultado: ${verifyCorreta}\n`);

    // Passo 4: Verificar com senha errada
    console.log('4️⃣ Verificando com senha errada...');
    const verifyErrada = await verificarSenha('OutraSenha123', hash);
    console.log(`   ${!verifyErrada ? '✅' : '❌'} Resultado: ${verifyErrada} (deve ser false)\n`);

    // Passo 5: Verificar com string vazia
    console.log('5️⃣ Verificando com string vazia...');
    const verifyVazia = await verificarSenha('', hash);
    console.log(`   ${!verifyVazia ? '✅' : '❌'} Resultado: ${verifyVazia} (deve ser false)\n`);

    if (verifyCorreta && !verifyErrada && !verifyVazia) {
      console.log('✅ SISTEMA DE SENHA FUNCIONANDO CORRETAMENTE');
      return true;
    } else {
      console.log('❌ PROBLEMA DETECTADO NO SISTEMA DE SENHA');
      return false;
    }
  } catch (err) {
    console.error('❌ Erro:', err.message);
    return false;
  }
}

testar().then((sucesso) => {
  process.exit(sucesso ? 0 : 1);
});
