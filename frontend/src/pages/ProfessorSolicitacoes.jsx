import { Hourglass, CheckCircle2, Clock, CheckCircle } from 'lucide-react';
import api, { mensagemErro } from '../services/api';
import { useToast } from '../context/ToastContext';
import useApi from '../components/useApi';
import SaidasTable, { solicitacaoAberta } from '../components/SaidasTable';
import StatCards from '../components/StatCards';
import { ehHoje } from '../utils/format';

export default function ProfessorSolicitacoes() {
  const toast = useToast();
  const saidas = useApi('/saidas');
  const entradas = useApi('/entradas');

  const lista = saidas.data || [];
  const aguardandoCiencia = lista.filter((s) => solicitacaoAberta(s) && !s.professor_ciente).length;
  const comCiencia = lista.filter((s) => s.professor_ciente).length;
  const liberadasHoje = lista.filter((s) => s.status === 'LIBERADO' && ehHoje(s.horario_saida_real)).length;
  
  const marcarCiente = async (saidaId) => {
    try {
      await api.post(`/saidas/${saidaId}/ciente`);
      toast.sucesso('Ciência registrada com sucesso.');
      saidas.recarregar();
    } catch (err) {
      toast.erro(mensagemErro(err));
    }
  };

  return (
    <>
      <div className="pagina-topo">
        <h1>Solicitações de saída antecipada</h1>
      </div>

      <StatCards
        itens={[
          {
            icone: Hourglass,
            rotulo: 'Aguardando minha ciência',
            valor: aguardandoCiencia,
            tom: 'amarelo',
          },
          {
            icone: CheckCircle2,
            rotulo: 'Com minha ciência registrada',
            valor: comCiencia,
            tom: 'verde',
          },
          {
            icone: Clock,
            rotulo: 'Liberadas hoje',
            valor: liberadasHoje,
            tom: 'azul',
          },
        ]}
      />

      <section className="cartao">
        <h2>Todas as solicitações</h2>
        {saidas.carregando ? (
          <p className="texto-suave">Carregando solicitações...</p>
        ) : saidas.erro ? (
          <p className="texto-suave">Erro ao carregar solicitações.</p>
        ) : lista.length === 0 ? (
          <p className="texto-suave">Nenhuma solicitação de saída antecipada.</p>
        ) : (
          <SaidasTable
            saidas={lista}
            consolidado
            acoes={(s) =>
              solicitacaoAberta(s) && !s.professor_ciente ? (
                <button
                  className="btn btn-primario btn-pequeno"
                  onClick={() => marcarCiente(s.id)}
                >
                  <CheckCircle size={14} /> Registrar ciência
                </button>
              ) : s.professor_ciente ? (
                <small className="texto-suave">✓ Ciência registrada</small>
              ) : null
            }
          />
        )}
      </section>
    </>
  );
}
