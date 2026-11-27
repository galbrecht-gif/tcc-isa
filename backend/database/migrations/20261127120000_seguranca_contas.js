exports.up = async function up(knex) {
  await knex.schema.alterTable('usuarios', (t) => {
    t.boolean('senha_confiavel').notNullable().defaultTo(false);
    t.integer('versao_sessao').notNullable().defaultTo(0);
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('usuarios', (t) => {
    t.dropColumn('senha_confiavel');
    t.dropColumn('versao_sessao');
  });
};
