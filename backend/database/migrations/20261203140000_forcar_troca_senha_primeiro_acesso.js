function emailsConfigurados() {
  return [...new Set(
    (process.env.ACESSO_COMPLETO_EMAILS || '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  )];
}

function exigirEmailsEmProducao(emails) {
  if (!emails.length && process.env.NODE_ENV === 'production') {
    throw new Error('Configure ACESSO_COMPLETO_EMAILS antes de executar esta migracao em producao.');
  }
}

exports.up = async function up(knex) {
  const emails = emailsConfigurados();
  exigirEmailsEmProducao(emails);
  if (!emails.length) return;

  await knex('usuarios')
    .whereIn(knex.raw('lower(email)'), emails)
    .update({
      deve_trocar_senha: true,
      versao_sessao: knex.raw('?? + 1', ['versao_sessao']),
      atualizado_em: new Date().toISOString(),
    });
};

exports.down = async function down(knex) {
  const emails = emailsConfigurados();
  exigirEmailsEmProducao(emails);
  if (!emails.length) return;

  await knex('usuarios')
    .whereIn(knex.raw('lower(email)'), emails)
    .where('deve_trocar_senha', true)
    .update({
      deve_trocar_senha: false,
      versao_sessao: knex.raw('?? + 1', ['versao_sessao']),
      atualizado_em: new Date().toISOString(),
    });
};
