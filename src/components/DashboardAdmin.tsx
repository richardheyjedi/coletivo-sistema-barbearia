import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  Users,
  Calendar,
  RefreshCw,
  Filter,
  type LucideIcon,
} from 'lucide-react';
import { DashboardMetrics, Agendamento } from '../types';
import { Alert, Button, Card, CardHeader, EmptyState, Loading, StatusBadge } from './ui';
import { formatarData, formatarPreco, hojeLocal } from '../lib/datas';

interface DashboardAdminProps {
  token: string;
}

function StatCard({
  titulo,
  valor,
  detalhe,
  icon: Icon,
  destaque = false,
}: {
  titulo: string;
  valor: React.ReactNode;
  detalhe: React.ReactNode;
  icon: LucideIcon;
  destaque?: boolean;
}) {
  return (
    <Card>
      <div className="flex justify-between items-start gap-3">
        <div className="min-w-0">
          <p className="text-[9px] text-neutral-500 font-black uppercase tracking-widest">{titulo}</p>
          <h3 className={`text-2xl font-bold mt-1.5 font-display ${destaque ? 'text-orange-500' : 'text-white'}`}>
            {valor}
          </h3>
          <div className="text-[10px] text-neutral-400 mt-2 font-semibold">{detalhe}</div>
        </div>
        <div
          className={`p-2.5 rounded-xl border shrink-0 ${
            destaque
              ? 'bg-orange-500/10 border-orange-500/20 text-orange-500'
              : 'bg-[#1A1A1A] border-[#2A2A2A] text-neutral-300'
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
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

      const resMetrics = await fetch('/api/dashboard', { headers });
      if (!resMetrics.ok) throw new Error('Erro ao carregar as métricas do dashboard.');
      setMetrics(await resMetrics.json());

      let urlAgendamentos = '/api/agendamentos';
      const params = [];
      if (filterDate) params.push(`data=${filterDate}`);
      if (filterStatus) params.push(`status=${filterStatus}`);
      if (params.length > 0) urlAgendamentos += `?${params.join('&')}`;

      const resAgendamentos = await fetch(urlAgendamentos, { headers });
      if (!resAgendamentos.ok) throw new Error('Erro ao carregar os agendamentos.');
      setAgendamentos(await resAgendamentos.json());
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
    setError('');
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
        setError(d.error || 'Erro ao alterar o status.');
        return;
      }

      carregarDados();
    } catch {
      setError('Erro de conexão ao alterar o status.');
    }
  };

  if (loading && !metrics) {
    return <Loading label="Carregando métricas..." />;
  }

  const hojeStr = hojeLocal();
  const filtroPeriodoTabs = [
    { id: 'todos' as const, label: `Todos (${agendamentos.length})` },
    { id: 'futuros' as const, label: `Futuros (${agendamentos.filter((ag) => ag.data >= hojeStr).length})` },
    { id: 'passados' as const, label: `Passados (${agendamentos.filter((ag) => ag.data < hojeStr).length})` },
  ];

  const agendamentosExibidos = agendamentos.filter((ag) => {
    if (filterPeriod === 'futuros') return ag.data >= hojeStr;
    if (filterPeriod === 'passados') return ag.data < hojeStr;
    return true;
  });

  return (
    <div className="space-y-6">
      {error && <Alert tipo="erro" onClose={() => setError('')}>{error}</Alert>}

      {metrics && (
        <>
          {/* Indicadores */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              titulo="Faturamento hoje"
              valor={formatarPreco(metrics.faturamento.hoje)}
              detalhe={
                <>Previsto: <span className="text-white font-bold">{formatarPreco(metrics.faturamento.estimadoHoje)}</span></>
              }
              icon={DollarSign}
              destaque
            />
            <StatCard
              titulo="Faturamento do mês"
              valor={formatarPreco(metrics.faturamento.mes)}
              detalhe={
                <>Previsto: <span className="text-orange-500 font-bold">{formatarPreco(metrics.faturamento.estimadoMes)}</span></>
              }
              icon={TrendingUp}
            />
            <StatCard
              titulo="Ocupação hoje"
              valor={
                <>
                  {metrics.taxaOcupacaoBarbeiros.length > 0
                    ? (
                        metrics.taxaOcupacaoBarbeiros.reduce((s, b) => s + b.taxa, 0) /
                        metrics.taxaOcupacaoBarbeiros.length
                      ).toFixed(0)
                    : 0}
                  %
                </>
              }
              detalhe="Média da equipe ativa"
              icon={Users}
              destaque
            />
            <StatCard
              titulo="Agendamentos no mês"
              valor={metrics.totalAgendamentos}
              detalhe={
                <span className="flex gap-1.5 flex-wrap">
                  <span className="text-emerald-400">{metrics.statusContagem.CONCLUIDO} concluídos</span>
                  <span className="text-neutral-600">·</span>
                  <span className="text-neutral-400">{metrics.statusContagem.CANCELADO} cancelados</span>
                </span>
              }
              icon={Calendar}
            />
          </div>

          {/* Ocupação e ranking */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader icon={Users} title="Ocupação de hoje por barbeiro" />
              {metrics.taxaOcupacaoBarbeiros.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="Nenhum barbeiro cadastrado"
                  description="Cadastre a equipe na aba Barbeiros & Escalas para acompanhar a ocupação."
                />
              ) : (
                <div className="space-y-4">
                  {metrics.taxaOcupacaoBarbeiros.map((b) => (
                    <div key={b.barbeiroId} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-neutral-200">{b.nome}</span>
                        <span className="text-neutral-400 font-semibold">
                          {b.taxa}% <span className="text-neutral-600">({b.minutosOcupados} de {b.minutosTrabalhados} min)</span>
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#1A1A1A] rounded-full overflow-hidden border border-[#2A2A2A]">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            b.taxa > 80 ? 'bg-red-500' : b.taxa > 50 ? 'bg-orange-500' : 'bg-neutral-500'
                          }`}
                          style={{ width: `${b.taxa}%` }}
                        />
                      </div>
                      <p className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider">{b.status}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <CardHeader icon={TrendingUp} title="Serviços mais procurados no mês" />
              {metrics.servicosMaisVendidos.length === 0 ? (
                <EmptyState
                  icon={TrendingUp}
                  title="Sem agendamentos no mês"
                  description="O ranking de serviços aparecerá conforme os agendamentos forem confirmados."
                />
              ) : (
                <div className="space-y-3">
                  {metrics.servicosMaisVendidos.slice(0, 5).map((s, idx) => (
                    <div
                      key={s.nome}
                      className="flex items-center justify-between p-3 bg-[#1A1A1A] border border-[#242424] rounded-xl hover:border-orange-500/30 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-display text-xs text-orange-500 font-bold bg-[#121212] border border-[#2A2A2A] h-7 w-7 flex items-center justify-center rounded-lg shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{s.nome}</p>
                          <p className="text-[10px] text-neutral-500 font-semibold">{s.quantidade} agendamento{s.quantidade === 1 ? '' : 's'}</p>
                        </div>
                      </div>
                      <span className="text-xs font-black text-white shrink-0">{formatarPreco(s.faturamento)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      {/* Agendamentos do sistema */}
      <Card>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-[#222222] pb-4 mb-4">
          <h4 className="font-black text-white flex items-center gap-2 text-[11px] uppercase tracking-widest">
            <Calendar className="h-4 w-4 text-orange-500" />
            Agendamentos do sistema
          </h4>

          {/* Filtros */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="flex items-center gap-1.5 bg-[#1A1A1A] px-3 py-2 rounded-xl border border-[#262626] text-xs text-neutral-300 w-full md:w-auto focus-within:border-orange-500 transition-colors">
              <Filter className="h-3 w-3 text-neutral-500 shrink-0" />
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="bg-transparent focus:outline-none text-white w-full font-semibold cursor-pointer"
                aria-label="Filtrar por data"
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-[#1A1A1A] px-3 py-2 rounded-xl border border-[#262626] text-xs text-neutral-300 font-semibold focus:outline-none w-full md:w-auto focus:border-orange-500 transition-colors cursor-pointer"
              aria-label="Filtrar por status"
            >
              <option value="">Todos os status</option>
              <option value="PENDENTE">Pendente</option>
              <option value="CONFIRMADO">Confirmado</option>
              <option value="CONCLUIDO">Concluído</option>
              <option value="CANCELADO">Cancelado</option>
              <option value="FALTOU">Faltou</option>
            </select>

            {(filterDate || filterStatus) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setFilterDate('');
                  setFilterStatus('');
                }}
              >
                Limpar filtros
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              onClick={carregarDados}
              title="Recarregar"
              aria-label="Recarregar"
            />
          </div>
        </div>

        {/* Sub-abas de período */}
        {!loading && agendamentos.length > 0 && (
          <div className="flex border-b border-[#222222] text-[10px] gap-1 mb-4">
            {filtroPeriodoTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterPeriod(tab.id)}
                className={`py-2 px-4 font-black uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                  filterPeriod === tab.id
                    ? 'border-orange-500 text-white'
                    : 'border-transparent text-neutral-500 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <Loading label="Atualizando agendamentos..." />
        ) : agendamentosExibidos.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="Nenhum agendamento encontrado"
            description="Ajuste os filtros acima ou aguarde novos agendamentos dos clientes."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#222222] text-neutral-500 font-black uppercase tracking-widest text-[9px] bg-[#161616]">
                  <th className="py-3.5 px-3">Data / hora</th>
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
                  const isFuturo = ag.data >= hojeStr;
                  return (
                    <tr key={ag.id} className="hover:bg-[#161616]/70 transition-colors">
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-white font-display">{ag.horario}</div>
                        <div className="text-[10px] text-neutral-500 font-semibold flex items-center gap-1.5">
                          {formatarData(ag.data)}
                          <span
                            className={`w-1.5 h-1.5 rounded-full inline-block ${isFuturo ? 'bg-emerald-500' : 'bg-neutral-600'}`}
                            title={isFuturo ? 'Futuro' : 'Passado'}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-white">{ag.cliente.nome}</div>
                        <div className="text-[10px] text-neutral-500 font-semibold">
                          {ag.cliente.telefone || ag.cliente.email}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-neutral-300 font-semibold">{ag.barbeiro.usuario.nome}</td>
                      <td className="py-3.5 px-3">
                        <div className="text-white font-semibold">{ag.servico.nome}</div>
                        <div className="text-[10px] text-neutral-500">{ag.servico.duracao} min</div>
                      </td>
                      <td className="py-3.5 px-3 font-bold text-white whitespace-nowrap">
                        {formatarPreco(ag.precoPago || ag.servico.preco || 0)}
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusBadge status={ag.status} />
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        {ag.status !== 'CONCLUIDO' && ag.status !== 'CANCELADO' && (
                          <div className="flex gap-1.5 justify-end">
                            <Button size="sm" onClick={() => alterarStatusAgendamento(ag.id, 'CONCLUIDO')}>
                              Concluir
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => alterarStatusAgendamento(ag.id, 'FALTOU')}
                              title="Cliente não compareceu"
                            >
                              Faltou
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => alterarStatusAgendamento(ag.id, 'CANCELADO')}
                            >
                              Cancelar
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
