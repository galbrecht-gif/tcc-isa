import { Check, Hourglass, ClipboardCheck, Clock } from 'lucide-react';
import api, { mensagemErro } from '../services/api';
import { useToast } from '../context/ToastContext';
import useApi from '../components/useApi';
import SaidasTable, { solicitacaoAberta } from '../components/SaidasTable';
import EntradasTable from '../components/EntradasTable';
import StatCards from '../components/StatCards';
import TurmaAlunos from '../components/TurmaAlunos';

export default function ProfessorPainel() {
  const toast = useToast();
  const saidas = useApi('/saidas');
  const entradas = useApi('/entradas');
  const turmas = useApi('/turmas');

  const saidasPendentes = (saidas.data || []).filter((s) => solicitacaoAberta(s) && !s.professor_ciente).length;
  const entradasPendentes = (entradas.data || []).filter((e) => !e.professor_ciente).length;
  const cientes = [...(saidas.data || []), ...(entradas.data || [])].filter((r) => r.professor_ciente).length;
  const ciente = async (tipo, id, recarregar) => {
    try {
      await api.post(`/${tipo}/${id}/ciente`);
      toast.sucesso('Ciência registrada.');
      recarregar();
    } catch (e) {
      toast.erro(mensagemErro(e));
    }
  };

  return (
    <>
      <div className="pagina-topo">
        <h1>Painel da turma</h1>
      </div>
      <StatCards
        itens={[
          { icone: Hourglass, rotulo: 'Saídas aguardando ciência', valor: saidasPendentes, tom: 'vermelho' },
          { icone: Clock, rotulo: 'Entradas aguardando ciência', valor: entradasPendentes, tom: 'amarelo' },
          { icone: ClipboardCheck, rotulo: 'Registros com ciência', valor: cientes, tom: 'verde' },
        ]}
      />
      <section className="cartao">
        <h2>Meus cursos e turmas</h2>
        {!turmas.data?.length && <p className="texto-suave">Nenhuma turma vinculada ao seu perfil. Peça à gestão para associar seus cursos.</p>}
        <div className="professor-turmas">
          {(turmas.data || []).map((turma) => (
            <article className="professor-turma" key={turma.id}>
              <div>
                <strong>{turma.curso}</strong>
                <span>{turma.nome}</span>
                <small>{turma.alunos_count} {turma.alunos_count === 1 ? 'aluno inscrito' : 'alunos inscritos'}</small>
              </div>
              <TurmaAlunos turma={turma} />
            </article>
          ))}
        </div>
      </section>
      <section className="cartao">
        <h2>Saídas antecipadas</h2>
        <SaidasTable
          saidas={saidas.data || []}
          consolidado
          acoes={(s) =>
            solicitacaoAberta(s) && !s.professor_ciente ? (
              <button className="btn btn-primario btn-pequeno" onClick={() => ciente('saidas', s.id, saidas.recarregar)}>
                <Check size={14} /> Ciente
              </button>
            ) : null
          }
        />
      </section>
      <section className="cartao">
        <h2>Entradas atrasadas</h2>
        <EntradasTable
          entradas={entradas.data || []}
          acoes={(e) =>
            !e.professor_ciente ? (
              <button className="btn btn-primario btn-pequeno" onClick={() => ciente('entradas', e.id, entradas.recarregar)}>
                <Check size={14} /> Ciente
              </button>
            ) : null
          }
        />
      </section>
    </>
  );
}
