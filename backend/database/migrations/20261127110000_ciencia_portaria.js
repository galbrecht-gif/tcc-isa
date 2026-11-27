exports.up = async function up(knex) {
  await knex.schema.alterTable('saidas_antecipadas', (t) => {
    t.boolean('portaria_ciente').notNullable().defaultTo(false);
    t.string('portaria_ciente_em', 30).nullable();
  });
  await knex('saidas_antecipadas').where({ status: 'LIBERADO' }).update({
    portaria_ciente: true,
    portaria_ciente_em: knex.ref('horario_saida_real'),
  });
};

exports.down = async function down(knex) {
  await knex.schema.alterTable('saidas_antecipadas', (t) => {
    t.dropColumn('portaria_ciente');
    t.dropColumn('portaria_ciente_em');
  });
};
