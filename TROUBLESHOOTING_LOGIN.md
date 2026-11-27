# 🔧 Guia de Troubleshooting: Aluno Cria Conta Mas Não Consegue Fazer Login

## Problema
- Aluno cria conta com email e senha
- Recebe mensagem: "Conta criada. Agora você já pode entrar com seu e-mail e senha."
- **Tenta fazer login → Recebe "E-mail ou senha incorretos"** ❌

## Causas Raiz Possíveis

### 1. **Senha não foi salva no banco de dados**
**Sintoma**: Campo `senha_hash` está vazio ou NULL

**Como verificar**:
```bash
node scripts/diagnostico-completo.js "email-do-aluno@example.com"
```

**Se confirmar**:
```sql
SELECT id, email, senha_hash, ativo FROM usuarios WHERE email = 'email@example.com';
-- Se senha_hash for NULL:
UPDATE usuarios SET deve_trocar_senha = 1 WHERE id = <ID>;
```

**Solução**: Aluno precisa definir a senha:
1. Acessar: `/senha-aluno`
2. Informar email
3. Receber código (via email)
4. Definir nova senha

---

### 2. **Usuário está marcado como inativo**
**Sintoma**: `ativo = 0` ou `ativo = false` no banco

**Como verificar**:
```sql
SELECT id, email, ativo FROM usuarios WHERE lower(email) = LOWER('email@example.com');
```

**Solução**:
```sql
UPDATE usuarios SET ativo = 1 WHERE lower(email) = LOWER('email@example.com');
```

---

### 3. **Email está com case-sensitive incorreto**
**Sintoma**: Email salvo como `Email@Example.COM` mas tenta login com `email@example.com`

**Como verificar**: O backend normaliza automaticamente com `toLowerCase()`. Verifique:
```sql
SELECT DISTINCT email FROM usuarios WHERE role = 'aluno';
-- Compare com o email do aluno
```

**Solução**: O backend já trata isso, mas se ainda tiver problema:
```sql
UPDATE usuarios SET email = LOWER(email) WHERE role = 'aluno';
```

---

### 4. **Hash da senha está corrompido**
**Sintoma**: `senha_hash` não começa com `scrypt$`

**Como verificar**:
```bash
node scripts/diagnostico-completo.js "email-do-aluno@example.com"
```

Procure por: "Formato: ❌ Inválido"

**Solução**: Resetar senha do aluno (mesma solução #1)

---

### 5. **Problema de Encoding de Caracteres**
**Sintoma**: Senha tem acentos, caracteres especiais ou emojis

**Como verificar**:
```sql
SELECT id, email, LENGTH(senha_hash), HEX(senha_hash) FROM usuarios WHERE lower(email) = LOWER('email@example.com');
```

**Solução**:
1. Aluno redefinir senha sem acentos/caracteres especiais
2. Use apenas: A-Z, a-z, 0-9, e símbolos: ! @ # $ % ^ & * -

---

### 6. **Problema no Frontend (não está enviando a senha)**
**Sintoma**: Campo `senha_hash` fica NULL após criar a conta

**Como verificar**: Abrir DevTools (F12) → Network:
1. Ir para `/cadastro-aluno`
2. Preencher formulário
3. Clicar "Criar conta"
4. Na aba Network, procurar por `cadastro`
5. Ver requisição POST `/api/auth/senha/aluno/cadastro`
6. Verificar se o campo `senha` está sendo enviado

**Se a senha NÃO está sendo enviada**:
- Problema está no frontend

**Se está sendo enviada**:
- Problema está no backend

---

## 🚨 Soluções Rápidas

### Solução 1: Script de Limpeza (Reset do Aluno)
```bash
# Remover aluno do banco e deixar criar novo cadastro
DELETE FROM aluno_responsavel WHERE aluno_id = <ID>;
DELETE FROM usuarios WHERE id = <ID>;

# Pronto, aluno pode fazer cadastro novo
```

### Solução 2: Reativar Aluno Inativo
```bash
UPDATE usuarios SET ativo = 1 WHERE lower(email) = LOWER('email@example.com');
```

### Solução 3: Forçar Redefinição de Senha
```bash
# Marcar que deve trocar senha
UPDATE usuarios SET deve_trocar_senha = 1 WHERE lower(email) = LOWER('email@example.com');

# Depois aluno vai em /senha-aluno e define uma nova
```

---

## 📞 Coletando Informações para o Suporte

Se o problema persistir, colete essas informações:

```bash
# 1. Executar diagnóstico
node scripts/diagnostico-completo.js "email-do-aluno@example.com"

# 2. Executar testes
npm test

# 3. Verificar logs do servidor (se em produção no Render)
# Render Dashboard → App → Logs → procurar por "LOGIN" ou "CADASTRO"
```

**Enviar ao suporte técnico**:
1. Output do script `diagnostico-completo.js`
2. Output de `npm test` (se houver falhas)
3. Email do aluno afetado
4. Data/hora quando tentou fazer login
5. Mensagem de erro exata que recebeu

---

## ✅ Verificação Final

Depois de aplicar a solução, teste:

```bash
# Terminal
curl -X POST http://localhost:3000/api/auth/senha/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "email-do-aluno@example.com",
    "senha": "senha-digitada"
  }'

# Esperado (sucesso):
# {"usuario": {...}, "home": "/aluno"}

# Erro:
# {"erro": "E-mail ou senha incorretos."}
```

Ou no navegador em modo desenvolvimento:
1. Abrir DevTools (F12)
2. Console
3. Executar:
```javascript
fetch('/api/auth/senha/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'email@example.com',
    senha: 'sua-senha'
  })
}).then(r => r.json()).then(console.log)
```

---

## 🔗 Documentação

- [Fluxo de Autenticação](../src/middlewares/auth.js)
- [Controller de Autenticação](../src/controllers/authController.js)
- [Serviço de Senha](../src/services/passwordService.js)
- [Modelo de Usuário](../src/models/usuarioModel.js)

---

**Ultima atualização**: 2026-11-26
