const notif = require('./notificacaoService');

const ABERTOS = ['AGUARDANDO_RESPONSAVEL', 'AGUARDANDO_GESTOR', 'AGUARDANDO_PORTARIA'];

function atualizarSituacao(saida, alteracoes, agora) {
  const atual = { ...saida, ...alteracoes };
  let status;
  if (atual.responsavel_status === 'NAO_AUTORIZADO' || atual.gestor_status === 'RECUSADO') status = 'RECUSADO';
  else if (atual.fluxo_menor && atual.responsavel_status === 'PENDENTE') status = 'AGUARDANDO_RESPONSAVEL';
  else if (atual.gestor_status !== 'APROVADO') status = 'AGUARDANDO_GESTOR';
  else if (!atual.professor_ciente || !atual.portaria_ciente) status = 'AGUARDANDO_PORTARIA';
  else status = 'LIBERADO';
  return {
    ...alteracoes,
    status,
    atualizado_em: agora,
    ...(status === 'LIBERADO' ? { horario_saida_real: agora } : {}),
  };
}

async function notificarLiberacao(saida) {
  if (saida.status === 'LIBERADO') {
    await notif.notificar([saida.aluno_id], {
      titulo: 'Saida liberada',
      mensagem: 'Sua saida foi liberada apos as confirmacoes necessarias.',
      link: '/aluno',
    });
  }
}

module.exports = { ABERTOS, atualizarSituacao, notificarLiberacao };
