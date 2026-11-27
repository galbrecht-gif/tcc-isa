# 🔧 Diagnóstico: Aluno criou conta mas não consegue fazer login

## Problema Relatado
- Aluno cria uma conta com email e senha ✅
- Aluno tenta fazer login com aquele email e senha ❌ (falha)

## Checklist de Diagnóstico

### 1️⃣ Verificar se a conta foi criada corretamente

**Localmente:**
```bash
cd backend
node scripts/diagnostico-senha.js seu-email@example.com
```

**Em produção (com `DEBUG_SENHA=true` e sessão de gestor autenticada):**
```bash
# cookies.txt deve conter uma sessão válida de gestor
curl -b cookies.txt https://seu-dominio.com/api/debug/usuario/seu-email@example.com
```

Procure por:
- ✅ **Usuário encontrado**: Conta foi criada
- ✅ **Ativo: true**: Conta está ativa
- ✅ **Senha hash: Presente**: Senha foi salva no banco

### 2️⃣ Se a senha NÃO está salva

**Problema**: O campo `senha_hash` está vazio ou NULL

**Causa Provável**: 
- O backend recebeu `senha: undefined`
- A validação de senha falhou silenciosamente
- Erro ao fazer hash da senha

**Solução**:
```bash
# No banco de dados, execute:
UPDATE usuarios 
SET senha_hash = NULL 
WHERE email = LOWER('seu-email@example.com');

# Depois o aluno deve definir a senha via:
# GET /api/public/turmas
# POST /api/auth/senha/aluno/codigo (com o email)
# POST /api/auth/senha/aluno/definir (com código + nova senha)
```

### 3️⃣ Se a senha ESTÁ salva mas login não funciona

**Teste de login direto:**

```bash
# Localmente
curl -X POST http://localhost:3000/api/auth/senha/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "seu-email@example.com",
    "senha": "sua-senha-aqui"
  }'
```

**Em produção:**
```bash
curl -X POST https://seu-dominio.com/api/auth/senha/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "seu-email@example.com",
    "senha": "sua-senha-aqui"
  }'
```

**Erros possíveis:**

| Erro | Causa | Solução |
|------|-------|---------|
| `401 - E-mail ou senha incorretos` | Senha está errada ou usuário inativo | Verificar senha / reativar usuário |
| `400 - Dados inválidos` | Email ou senha malformado | Verificar formato dos dados |
| `500 - Erro interno` | Erro no servidor | Verificar logs do servidor |

### 4️⃣ Listar todos os alunos com info de senha

**Localmente ou em development, com sessão de gestor autenticada:**
```bash
curl -b cookies.txt http://localhost:3000/api/debug/alunos

# Em produção (com DEBUG_SENHA=true e sessão de gestor):
curl -b cookies.txt https://seu-dominio.com/api/debug/alunos
```

Deve mostrar algo como:
```json
{
  "total": 2,
  "alunos": [
    {
      "id": 1,
      "nome": "João Silva",
      "email": "joao@example.com",
      "tem_senha": "SIM"
    },
    {
      "id": 2,
      "nome": "Maria Santos",
      "email": "maria@example.com", 
      "tem_senha": "NÃO"
    }
  ]
}
```

## 🐛 Problemas Comuns

### A. Email está sendo normalizado diferentemente
- **Verificar**: O email está salvo em minúsculas?
- **Solução**: Frontend e backend normalizam o email automaticamente. Se tiver problema, resetar BD.

### B. Frontend não está enviando a senha
- **Verificar**: Abrir DevTools (F12) → Network → ver requisição POST `/auth/senha/aluno/cadastro`
- **Procure**: Se o campo `senha` está sendo enviado

### C. Problemas de encoding de caracteres especiais
- **Verificar**: Se a senha tem caracteres especiais (acentos, símbolos)
- **Solução**: Usar apenas ASCII no login

### D. Cache ou cookie
- **Verificar**: Limpar cache do navegador
- **Solução**: Abrir em navegação privada/incognito

## 📊 Relatório para o desenvolvedor

Quando reportar o bug, forneça:
1. Email da conta do aluno
2. Se recebeu mensagem de sucesso ao criar a conta
3. Erro exato ao tentar fazer login
4. Output do comando `node scripts/diagnostico-senha.js seu-email@example.com`
5. Output do endpoint `GET /api/debug/usuario/seu-email@example.com`

## 🔒 IMPORTANTE - Remover Debug em Produção

Depois de diagnosticar, remova ou desabilite as rotas de debug:

**Opção 1 - Remover código:**
```bash
# Editar: backend/src/routes/index.js
# Remover as linhas entre:
# "// 🔧 DEBUG ROUTES..." e "}"
```

**Opção 2 - Desabilitar:**
```bash
# Remover a variável de ambiente DEBUG_SENHA
# Ou adicionar verificação para apenas desarrollo
```

---

**Ultima atualização**: 2026-11-26
