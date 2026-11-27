/**
 * Endpoint de DEBUG para diagnosticar problema de senha
 * Adicione isso temporariamente ao backend para debug
 * 
 * GET /api/debug/usuario/:email
 * Retorna informações sobre um usuário específico
 */

const debug = {
  buscarUsuario: async (req, res) => {
    if (process.env.NODE_ENV === 'production' && process.env.DEBUG_SENHA !== 'true') {
      return res.status(403).json({ erro: 'Debug desabilitado em produção' });
    }

    const db = require('../config/database');
    const { email } = req.params;
    
    if (!email) {
      return res.status(400).json({ erro: 'Email é obrigatório' });
    }

    try {
      const usuario = await db('usuarios')
        .whereRaw('lower(email) = ?', [email.toLowerCase().trim()])
        .first();

      if (!usuario) {
        return res.json({
          encontrado: false,
          email_procurado: email,
          email_normalizado: email.toLowerCase().trim(),
          mensagem: 'Usuário não encontrado'
        });
      }

      return res.json({
        encontrado: true,
        id: usuario.id,
        email: usuario.email,
        email_original: email,
        email_normalizado: email.toLowerCase().trim(),
        role: usuario.role,
        ativo: usuario.ativo,
        possui_senha: !!usuario.senha_hash,
        hash_primeiros_chars: usuario.senha_hash ? usuario.senha_hash.substring(0, 50) + '...' : 'N/A',
        deve_trocar_senha: usuario.deve_trocar_senha,
        criado_em: usuario.criado_em,
        atualizado_em: usuario.atualizado_em,
      });
    } catch (err) {
      res.status(500).json({ erro: err.message });
    }
  },

  listarAlunos: async (req, res) => {
    if (process.env.NODE_ENV === 'production' && process.env.DEBUG_SENHA !== 'true') {
      return res.status(403).json({ erro: 'Debug desabilitado em produção' });
    }

    const db = require('../config/database');
    
    try {
      const alunos = await db('usuarios')
        .where({ role: 'aluno', ativo: true })
        .select('id', 'nome', 'email', 'ativo', 'deve_trocar_senha')
        .select(
          db.raw(`CASE WHEN senha_hash IS NOT NULL THEN 'SIM' ELSE 'NÃO' END as tem_senha`),
          db.raw(`CASE WHEN senha_hash IS NOT NULL THEN SUBSTRING(senha_hash, 1, 30) || '...' ELSE 'N/A' END as hash_preview`)
        )
        .limit(50);

      res.json({ total: alunos.length, alunos });
    } catch (err) {
      res.status(500).json({ erro: err.message });
    }
  },
};

module.exports = debug;
