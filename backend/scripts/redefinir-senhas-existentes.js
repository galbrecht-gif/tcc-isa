const db = require('../src/config/database');
const { agoraISO } = require('../src/services/dateService');
const { hashSenha, validarSenha } = require('../src/services/passwordService');

async function redefinirSenhasExistentes(senhaTemporaria) {
  validarSenha(senhaTemporaria);
  return db.transaction(async (trx) => {
    const usuarios = await trx('usuarios')
      .whereIn('role', ['aluno', 'professor', 'gestor', 'portaria'])
      .select('id');
    const atualizadoEm = agoraISO();
    for (const usuario of usuarios) {
      await trx('usuarios').where({ id: usuario.id }).update({
        senha_hash: await hashSenha(senhaTemporaria),
        senha_confiavel: true,
        deve_trocar_senha: true,
        versao_sessao: trx.raw('?? + 1', ['versao_sessao']),
        atualizado_em: atualizadoEm,
      });
    }
    return usuarios.length;
  });
}

module.exports = redefinirSenhasExistentes;

if (require.main === module) {
  Promise.resolve()
    .then(() => {
      if (process.env.CONFIRMAR_REDEFINICAO_TODOS !== 'SIM') {
        throw new Error('Defina CONFIRMAR_REDEFINICAO_TODOS=SIM para confirmar a redefinicao de todas as contas.');
      }
      return redefinirSenhasExistentes(process.env.SENHA_TEMPORARIA_TODOS);
    })
    .then((total) => console.log(`${total} conta(s) redefinida(s). A troca de senha sera obrigatoria no proximo acesso.`))
    .catch((err) => {
      console.error(`Nao foi possivel redefinir as senhas: ${err.message}`);
      process.exitCode = 1;
    })
    .finally(() => db.destroy());
}
