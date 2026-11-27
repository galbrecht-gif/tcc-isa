#!/usr/bin/env node
/**
 * ⚡ CHECKLIST RÁPIDO: Aluno Não Consegue Fazer Login
 * 
 * Se um aluno criar uma conta mas não conseguir fazer login, siga estes passos:
 */

console.log(`
╔════════════════════════════════════════════════════════════════════════╗
║                 ⚡ CHECKLIST: PROBLEMA DE LOGIN                        ║
║            Aluno cria conta mas não consegue fazer login               ║
╚════════════════════════════════════════════════════════════════════════╝

📋 PASSO 1: Verificar no Banco de Dados
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Executar:
  cd backend
  node scripts/diagnostico-completo.js "email@example.com"

Procure por:
  ✅ Usuário encontrado
  ✅ Ativo: 1 (ou true)
  ✅ Possui senha_hash: SIM
  ✅ Formato: Válido

Se tiver ❌, vai indicar o problema


🧪 PASSO 2: Testar Sistema de Senha
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Executar:
  cd backend
  node scripts/testar-hash-senha.js

Esperado:
  ✅ SISTEMA DE SENHA FUNCIONANDO CORRETAMENTE


📊 PASSO 3: Rodar Testes Automatizados
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Executar:
  cd backend
  npm test

Procure por:
  ✔ cadastro público: cria aluno com senha (deve aparecer como PASSOU)


🔧 PASSO 4: Soluções Comuns
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Se diagnostico disse "Usuário inativo":
  UPDATE usuarios SET ativo = 1 WHERE lower(email) = LOWER('email@example.com');

Se diagnostico disse "Sem senha_hash":
  Aluno vai em /senha-aluno e define uma nova senha

Se diagnostico disse "Hash inválido":
  DELETE FROM usuarios WHERE id = <ID>;
  Aluno cria conta novamente


🌐 PASSO 5: Teste em Desenvolvimento
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Executar:
  cd frontend && npm run dev
  cd backend && npm run dev

Acessar: http://localhost:5173/cadastro-aluno
1. Criar uma conta de teste
2. Receber mensagem "Conta criada"
3. Ir para /login
4. Tentar fazer login

Se funcionar localmente mas não em produção:
  → Problema pode ser no servidor de produção
  → Verificar variáveis de ambiente
  → Verificar banco de dados em produção


🚀 PASSO 6: Deploy
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. Fazer commit:
   git add .
   git commit -m "fix: melhorias no fluxo de cadastro e login de aluno"

2. Push para produção (Render ou seu servidor)

3. Verificar logs:
   Render Dashboard → App → Logs

4. Testar:
   Ir para https://seu-dominio.com/cadastro-aluno
   Criar uma conta de teste
   Tentar fazer login


📞 SE AINDA NÃO FUNCIONAR
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Colete estas informações:

1. Output do diagnóstico:
   cd backend
   node scripts/diagnostico-completo.js "email@example.com"

2. Output dos testes:
   npm test

3. Logs do servidor (últimas 50 linhas)

4. Email do aluno afetado

5. Data/hora quando tentou fazer login

6. Mensagem de erro exata que recebeu

Envie tudo isso para análise.


💡 DICAS GERAIS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ Sempre clear do cache do navegador (Ctrl+Shift+Delete)
✅ Testar em modo incógnito/privado
✅ Verificar se a senha tem espaços extras no início/fim
✅ Testar com uma senha simples (sem acentos/emojis)
✅ Verificar se o email está escrito corretamente

╔════════════════════════════════════════════════════════════════════════╗
║                 ✅ FIM DO CHECKLIST                                    ║
║           Se ainda tiver dúvidas, consulte SOLUCAO_COMPLETA.md         ║
╚════════════════════════════════════════════════════════════════════════╝
`);
