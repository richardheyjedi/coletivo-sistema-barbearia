import React, { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, Users, Calendar, CheckCircle2, XCircle, AlertTriangle, User, RefreshCw, Sparkles, Filter } from 'lucide-react';
import { DashboardMetrics, Agendamento } from '../types';

interface DashboardAdminProps {
  token: string;
}

export default function DashboardAdmin({ token }: DashboardAdminProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPeriod, setFilterPeriod] = useState<'todos' | 'futuros' | 'passados'>('todos');

  const carregarDados = async () => {
    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: `Bearer ${token}` };

      // Carregar métricas do dashboard
      const resMetrics = await fetch('/api/dashboard', { headers });
      if (!resMetrics.ok) throw new Error('Erro ao carregar dados do dashboard.');
      const dataMetrics = await resMetrics.json();
      setMetrics(dataMetrics);

      // Carregar agendamentos gerais
      let urlAgendamentos = '/api/agendamentos';
      const params = [];
      if (filterDate) params.push(`data=${filterDate}`);
      if (filterStatus) params.push(`status=${filterStatus}`);
      if (params.length > 0) urlAgendamentos += `?${params.join('&')}`;

      const resAgendamentos = await fetch(urlAgendamentos, { headers });
      if (!resAgendamentos.ok) throw new Error('Erro ao carregar agendamentos.');
      const dataAgendamentos = await resAgendamentos.json();
      setAgendamentos(dataAgendamentos);
    } catch (err: any) {
      setError(err.message || 'Falha ao buscar dados do servidor.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, [filterDate, filterStatus]);

  const alterarStatusAgendamento = async (id: string, novoStatus: string) => {
    try {
      const res = await fetch(`/api/agendamentos/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: novoStatus }),
      });

      if (!res.ok) {
        const d = await res.json();
        alert(d.error || 'Erro ao alterar status.');
        return;
      }

      carregarDados();
    } catch (err) {
      alert('Erro ao processar a requisição.');
    }
  };

  if (loading && !metrics) {
    return (
      <div className="flex justify-center items-center h-64">
        <RefreshCw className="animate-spin text-orange-500 h-8 w-8" />
        <span className="ml-2 text-neutral-400 font-bold uppercase tracking-wider text-[10px]">Carregando métricas...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 selection:bg-orange-500 selection:text-black">
      {/* Mensagem de Erro */}
      {error && (
        <div className="p-4 bg-red-950/20 border border-red-500/30 rounded-xl text-red-400 text-xs font-semibold">
          {error}
        </div>
      )}

      {metrics && (
        <>
          {/* CARDS DE STATS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg shadow-black/40">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] text-neutral-500 font-black uppercase tracking-widest">Faturamento Hoje</p>
                  <h3 className="text-2xl font-black mt-1 text-orange-500 font-display">
                    R$ {metrics.faturamento.hoje.toFixed(2)}
                  </h3>
                  <p className="text-[10px] text-neutral-400 mt-2 font-semibold">
                    Estimado: <span className="text-white font-mono font-bold">R$ {metrics.faturamento.estimadoHoje.toFixed(2)}</span>
                  </p>
                </div>
                <div className="p-2.5 bg-orange-500/10 border border-orange-500/20 rounded-xl text-orange-500">
                  <DollarSign className="h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg shadow-black/40">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] text-neutral-500 font-black uppercase tracking-widest">Faturamento do Mês</p>
                  <h3 className="text-2xl font-black mt-1 text-white font-display">
                    R$ {metrics.faturamento.mes.toFixed(2)}
                  </h3>
                  <p className="text-[10px] text-neutral-400 mt-2 font-semibold">
                    Estimado: <span className="text-orange-500 font-mono font-bold">R$ {metrics.faturamento.estimadoMes.toFixed(2)}</span>
                  </p>
                </div>
                <div className="p-2.5 bg-neutral-800 border border-[#2A2A2A] rounded-xl text-neutral-300">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg shadow-black/40">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] text-neutral-500 font-black uppercase tracking-widest">Ocupação Hoje</p>
                  <h3 className="text-2xl font-black mt-1 text-orange-400 font-display">
                    {metrics.taxaOcupacaoBarbeiros.length > 0
                      ? (
                          metrics.taxaOcupacaoBarbeiros.reduce((s, b) => s + b.taxa, 0) /
                          metrics.taxaOcupacaoBarbeiros.length
                        ).toFixed(1)
                      : 0}
                    %
                  </h3>
                  <p className="text-[10px] text-neutral-400 mt-2 font-semibold uppercase tracking-wider">Média da equipe ativa</p>
                </div>
                <div className="p-2.5 bg-orange-500/10 border border-orange-500/20 rounded-xl text-orange-400">
                  <Users className="h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg shadow-black/40">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] text-neutral-500 font-black uppercase tracking-widest">Agendamentos Totais</p>
                  <h3 className="text-2xl font-black mt-1 text-white font-display">{metrics.totalAgendamentos}</h3>
                  <div className="flex gap-1.5 text-[9px] font-black mt-2.5">
                    <span className="text-orange-400 bg-orange-500/10 border border-orange-500/20 px-1.5 py-0.5 rounded uppercase tracking-wider">Concluídos: {metrics.statusContagem.CONCLUIDO}</span>
                    <span className="text-red-400 bg-red-500/10 border border-red-500/20 px-1.5 py-0.5 rounded uppercase tracking-wider">Cancelados: {metrics.statusContagem.CANCELADO}</span>
                  </div>
                </div>
                <div className="p-2.5 bg-neutral-800 border border-[#2A2A2A] rounded-xl text-neutral-300">
                  <Calendar className="h-5 w-5" />
                </div>
              </div>
            </div>
          </div>

          {/* OCUPAÇÃO E SERVIÇOS MAIS VENDIDOS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Ocupação por Barbeiro */}
            <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-black text-white flex items-center gap-2 text-xs uppercase tracking-widest">
                  <Users className="h-4 w-4 text-orange-500" />
                  Taxa de Ocupação Hoje por Barbeiro
                </h4>
                <Sparkles className="h-4 w-4 text-orange-500 animate-pulse" />
              </div>
              <div className="space-y-4">
                {metrics.taxaOcupacaoBarbeiros.map((b) => (
                  <div key={b.barbeiroId} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-neutral-200">{b.nome}</span>
                      <span className="text-neutral-400 font-mono font-bold">
                        {b.taxa}% ({b.minutosOcupados}m / {b.minutosTrabalhados}m)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#1A1A1A] rounded-full overflow-hidden border border-[#2A2A2A]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          b.taxa > 80 ? 'bg-red-500' : b.taxa > 50 ? 'bg-orange-500' : 'bg-neutral-500'
                        }`}
                        style={{ width: `${b.taxa}%` }}
                      ></div>
                    </div>
                    <p className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider">{b.status}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Serviços mais vendidos */}
            <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg space-y-4">
              <h4 className="font-black text-white flex items-center gap-2 text-xs uppercase tracking-widest">
                <TrendingUp className="h-4 w-4 text-orange-500" />
                Serviços Mais Procurados
              </h4>
              {metrics.servicosMaisVendidos.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-neutral-500 py-6 italic">
                  Nenhum serviço agendado até o momento.
                </div>
              ) : (
                <div className="space-y-3">
                  {metrics.servicosMaisVendidos.slice(0, 5).map((s, idx) => (
                    <div key={s.nome} className="flex items-center justify-between p-3 bg-[#1A1A1A] border border-[#262626] rounded-xl hover:border-orange-500/45 transition duration-200">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-orange-500 font-black bg-[#121212] border border-[#2A2A2A] px-2 py-1 rounded-lg">
                          #{idx + 1}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-white">{s.nome}</p>
                          <p className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider">{s.quantidade} agendamentos</p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-white font-mono">
                        R$ {s.faturamento.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* PAINEL DE FILTRO E LOG DE AGENDAMENTOS */}
      <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#222222] pb-4">
          <h4 className="font-black text-white flex items-center gap-2 text-xs uppercase tracking-widest">
            <Calendar className="h-4 w-4 text-orange-500" />
            Todos os Agendamentos do Sistema
          </h4>

          {/* Filtros */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="flex items-center gap-1.5 bg-[#1A1A1A] px-3 py-1.5 rounded-xl border border-[#262626] text-xs text-neutral-300 w-full md:w-auto focus-within:border-orange-500 transition">
              <Filter className="h-3 w-3 text-neutral-500" />
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="bg-transparent focus:outline-none text-white w-full font-mono font-bold cursor-pointer"
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-[#1A1A1A] px-3 py-2 rounded-xl border border-[#262626] text-xs text-neutral-300 font-bold focus:outline-none w-full md:w-auto focus:border-orange-500 transition cursor-pointer"
            >
              <option value="">Todos os Status</option>
              <option value="PENDENTE">Pendente</option>
              <option value="CONFIRMADO">Confirmado</option>
              <option value="CONCLUIDO">Concluído</option>
              <option value="CANCELADO">Cancelado</option>
              <option value="FALTOU">Faltou</option>
            </select>

            {(filterDate || filterStatus) && (
              <button
                onClick={() => {
                  setFilterDate('');
                  setFilterStatus('');
                }}
                className="text-[9px] text-neutral-400 hover:text-white hover:border-orange-500 font-black uppercase tracking-widest py-2 px-3 border border-[#262626] rounded-xl bg-[#1A1A1A] transition cursor-pointer"
              >
                Limpar Filtros
              </button>
            )}

            <button
              onClick={carregarDados}
              className="p-2 bg-[#1A1A1A] hover:bg-[#222222] active:bg-orange-500 active:text-black rounded-xl border border-[#262626] text-neutral-400 hover:text-orange-500 transition cursor-pointer"
              title="Recarregar"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* SUB-TABS DE PERÍODO (TODOS, FUTUROS, PASSADOS) */}
        {!loading && agendamentos.length > 0 && (
          <div className="flex border-b border-[#222222] text-[10px] sm:text-xs gap-2 pt-1 pb-2">
            <button
              onClick={() => setFilterPeriod('todos')}
              className={`py-2 px-4 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
                filterPeriod === 'todos'
                  ? 'border-orange-500 text-white'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              Todos ({agendamentos.length})
            </button>
            <button
              onClick={() => setFilterPeriod('futuros')}
              className={`py-2 px-4 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
                filterPeriod === 'futuros'
                  ? 'border-orange-500 text-white'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              Futuros ({agendamentos.filter(ag => ag.data >= new Date().toISOString().split('T')[0]).length})
            </button>
            <button
              onClick={() => setFilterPeriod('passados')}
              className={`py-2 px-4 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
                filterPeriod === 'passados'
                  ? 'border-orange-500 text-white'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              Passados ({agendamentos.filter(ag => ag.data < new Date().toISOString().split('T')[0]).length})
            </button>
          </div>
        )}

        {/* LISTA DE AGENDAMENTOS */}
        {loading ? (
          <div className="text-center py-8 text-neutral-500 text-xs flex justify-center items-center gap-2">
            <RefreshCw className="animate-spin h-4 w-4 text-orange-500" /> Atualizando tabela...
          </div>
        ) : (() => {
          const hojeStr = new Date().toISOString().split('T')[0];
          const agendamentosExibidos = agendamentos.filter((ag) => {
            if (filterPeriod === 'futuros') {
              return ag.data >= hojeStr;
            }
            if (filterPeriod === 'passados') {
              return ag.data < hojeStr;
            }
            return true;
          });

          if (agendamentosExibidos.length === 0) {
            return (
              <div className="text-center py-10 text-neutral-500 text-xs italic">
                Nenhum agendamento encontrado para o período selecionado ({filterPeriod === 'futuros' ? 'Futuros' : filterPeriod === 'passados' ? 'Passados' : 'Todos'}).
              </div>
            );
          }

          return (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#222222] text-neutral-400 font-black uppercase tracking-widest text-[9px] bg-[#161616]">
                    <th className="py-3.5 px-3">Data/Hora</th>
                    <th className="py-3.5 px-3">Cliente</th>
                    <th className="py-3.5 px-3">Barbeiro</th>
                    <th className="py-3.5 px-3">Serviço</th>
                    <th className="py-3.5 px-3">Preço</th>
                    <th className="py-3.5 px-3">Status</th>
                    <th className="py-3.5 px-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222222] text-neutral-300">
                  {agendamentosExibidos.map((ag) => {
                    const dataFormatada = ag.data.split('-').reverse().join('/');
                    const isFuturo = ag.data >= hojeStr;
                    return (
                      <tr key={ag.id} className="hover:bg-[#161616]/70 transition">
                        <td className="py-3.5 px-3 font-mono">
                          <div className="font-bold text-white">{ag.horario}</div>
                          <div className="text-[10px] text-neutral-500 font-bold flex items-center gap-1">
                            {dataFormatada}
                            <span className={`w-1.5 h-1.5 rounded-full inline-block ${isFuturo ? 'bg-emerald-500' : 'bg-neutral-600'}`} title={isFuturo ? 'Futuro' : 'Passado'} />
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-white">{ag.cliente.nome}</div>
                          <div className="text-[10px] text-neutral-500 font-mono font-semibold">
                            {ag.cliente.telefone || ag.cliente.email}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-neutral-300 font-bold">
                          {ag.barbeiro.usuario.nome}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="text-white font-bold">{ag.servico.nome}</div>
                          <div className="text-[10px] text-neutral-500 font-mono font-medium">{ag.servico.duracao} min</div>
                        </td>
                        <td className="py-3.5 px-3 font-mono font-black text-white">
                          R$ {(ag.precoPago || ag.servico.preco || 0).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase inline-block border ${
                              ag.status === 'CONCLUIDO'
                                ? 'bg-orange-500/15 text-orange-400 border-orange-500/30'
                                : ag.status === 'CONFIRMADO'
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                : ag.status === 'PENDENTE'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : ag.status === 'FALTOU'
                                ? 'bg-rose-950/20 text-rose-400 border-rose-500/20'
                                : 'bg-red-500/10 text-red-400 border-red-500/20'
                            }`}
                          >
                            {ag.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap">
                          {ag.status !== 'CONCLUIDO' && ag.status !== 'CANCELADO' && (
                            <div className="flex gap-1.5 justify-end">
                              <button
                                onClick={() => alterarStatusAgendamento(ag.id, 'CONCLUIDO')}
                                className="px-2.5 py-1 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-black rounded-lg text-[9px] transition font-black uppercase tracking-wider cursor-pointer shadow-md shadow-orange-500/10"
                              >
                                Concluir
                              </button>
                              <button
                                onClick={() => alterarStatusAgendamento(ag.id, 'FALTOU')}
                                className="px-2.5 py-1 bg-[#1A1A1A] hover:bg-[#222222] border border-[#2A2A2A] text-neutral-400 hover:text-white rounded-lg text-[9px] transition font-bold uppercase tracking-wider cursor-pointer"
                                title="Faltou"
                              >
                                Faltou
                              </button>
                              <button
                                onClick={() => alterarStatusAgendamento(ag.id, 'CANCELADO')}
                                className="px-2.5 py-1 bg-red-950/20 hover:bg-red-900/40 border border-red-500/30 text-red-400 rounded-lg text-[9px] transition font-bold uppercase tracking-wider cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
