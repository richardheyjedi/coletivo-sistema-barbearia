import React, { useState, useEffect } from 'react';
import { Calendar, Clock, DollarSign, RefreshCw, Scissors, Phone } from 'lucide-react';
import { Agendamento } from '../types';
import { Alert, Button, Card, CardHeader, EmptyState, Loading, StatusBadge } from './ui';
import { formatarData, formatarPreco, hojeLocal } from '../lib/datas';

interface PainelBarbeiroProps {
  token: string;
  barbeiroPerfilId: string;
  nomeBarbeiro: string;
}

export default function PainelBarbeiro({ token, barbeiroPerfilId, nomeBarbeiro }: PainelBarbeiroProps) {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dataSelecionada, setDataSelecionada] = useState(hojeLocal());
  const [updatingIds, setUpdatingIds] = useState<Record<string, boolean>>({});

  const carregarAgenda = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/agendamentos?data=${dataSelecionada}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Falha ao carregar a agenda.');
      const data = await res.json();
      setAgendamentos(data);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar a agenda.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (barbeiroPerfilId) {
      carregarAgenda();
    }
  }, [dataSelecionada, barbeiroPerfilId]);

  const alterarStatus = async (id: string, novoStatus: string) => {
    const originais = [...agendamentos];

    // Atualização otimista para resposta visual imediata
    setUpdatingIds((prev) => ({ ...prev, [id]: true }));
    setAgendamentos((prev) =>
      prev.map((ag) => (ag.id === id ? { ...ag, status: novoStatus as Agendamento['status'] } : ag))
    );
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

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao atualizar o status.');
        setAgendamentos(originais);
      }
    } catch {
      setError('Erro de conexão ao atualizar o status.');
      setAgendamentos(originais);
    } finally {
      setUpdatingIds((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    }
  };

  // Estatísticas do dia
  const agendamentosAtivos = agendamentos.filter((a) => ['CONFIRMADO', 'CONCLUIDO', 'PENDENTE'].includes(a.status));
  const faturamentoEstimado = agendamentos
    .filter((a) => ['CONFIRMADO', 'CONCLUIDO'].includes(a.status))
    .reduce((s, a) => s + (a.precoPago || a.servico.preco || 0), 0);
  const totalConcluido = agendamentos.filter((a) => a.status === 'CONCLUIDO').length;

  return (
    <div className="space-y-6">

      {/* Resumo do dia */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="flex items-center justify-between">
          <div>
            <span className="text-[9px] text-neutral-500 font-black uppercase tracking-widest">Atendimentos do dia</span>
            <h4 className="text-2xl font-bold mt-1 text-white font-display">{agendamentosAtivos.length}</h4>
            <p className="text-[10px] text-neutral-500 mt-1 font-bold uppercase tracking-wider">{totalConcluido} concluídos</p>
          </div>
          <div className="p-3 bg-orange-500/10 border border-orange-500/20 rounded-xl text-orange-500">
            <Scissors className="h-5 w-5" />
          </div>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <span className="text-[9px] text-neutral-500 font-black uppercase tracking-widest">Retorno do dia</span>
            <h4 className="text-2xl font-bold mt-1 text-orange-500 font-display">{formatarPreco(faturamentoEstimado)}</h4>
            <p className="text-[10px] text-neutral-500 mt-1 font-bold uppercase tracking-wider">Confirmados + concluídos</p>
          </div>
          <div className="p-3 bg-orange-500/10 border border-orange-500/20 rounded-xl text-orange-500">
            <DollarSign className="h-5 w-5" />
          </div>
        </Card>

        <Card className="space-y-2.5">
          <span className="text-[9px] text-neutral-500 font-black uppercase tracking-widest block">Ver agenda do dia</span>
          <div className="flex items-center gap-2 bg-[#1A1A1A] px-3.5 py-2.5 rounded-xl border border-[#262626] text-xs transition-colors focus-within:border-orange-500">
            <Calendar className="h-4 w-4 text-orange-500 shrink-0" />
            <input
              type="date"
              value={dataSelecionada}
              onChange={(e) => setDataSelecionada(e.target.value)}
              className="bg-transparent focus:outline-none text-white w-full font-semibold cursor-pointer"
            />
          </div>
        </Card>
      </div>

      {/* Agenda do dia */}
      <Card>
        <CardHeader
          icon={Clock}
          title={`Agenda de ${nomeBarbeiro.split(' ')[0]} — ${formatarData(dataSelecionada)}`}
          action={
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              onClick={carregarAgenda}
              title="Recarregar agenda"
              aria-label="Recarregar agenda"
            />
          }
        />

        <div className="space-y-4">
          {error && <Alert tipo="erro" onClose={() => setError('')}>{error}</Alert>}

          {loading ? (
            <Loading label="Atualizando agenda..." />
          ) : agendamentos.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Nenhum agendamento nesta data"
              description="Quando um cliente marcar horário com você para este dia, ele aparecerá aqui."
            />
          ) : (
            <div className="space-y-3">
              {agendamentos.map((ag) => {
                const encerrado = ['CONCLUIDO', 'CANCELADO', 'FALTOU'].includes(ag.status);
                return (
                  <div
                    key={ag.id}
                    className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                      ag.status === 'CANCELADO'
                        ? 'bg-[#1A1A1A]/20 border-[#222222] opacity-40'
                        : encerrado
                        ? 'bg-[#1A1A1A]/40 border-[#222222] opacity-70'
                        : 'bg-[#1A1A1A] border-[#242424] hover:border-orange-500/25'
                    }`}
                  >
                    {/* Horário + cliente */}
                    <div className="flex items-start gap-4">
                      <div className="bg-[#121212] border border-[#262626] text-orange-500 font-display font-bold text-center px-4 py-2.5 rounded-xl shrink-0">
                        <span className="block text-base leading-none">{ag.horario}</span>
                        <span className="block text-[8px] text-neutral-500 uppercase tracking-widest font-black mt-1.5">Horário</span>
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <h5 className="font-bold text-white text-sm">{ag.cliente.nome}</h5>
                        <p className="text-[10px] text-neutral-400 font-semibold flex items-center gap-1.5">
                          <Phone className="h-3 w-3 shrink-0" /> {ag.cliente.telefone || 'Sem telefone'}
                        </p>
                        <div className="flex items-center flex-wrap gap-x-3 gap-y-1 pt-0.5 text-[11px]">
                          <span className="font-bold text-neutral-200">{ag.servico.nome}</span>
                          <span className="text-neutral-600">·</span>
                          <span className="text-neutral-400 font-semibold">{ag.servico.duracao} min</span>
                          <span className="text-neutral-600">·</span>
                          <span className="text-orange-500 font-black">{formatarPreco(ag.servico.preco)}</span>
                        </div>
                        {ag.observacoes && (
                          <p className="bg-[#121212] border border-[#222222] px-3 py-2 rounded-lg text-[11px] text-neutral-400 leading-relaxed">
                            "{ag.observacoes}"
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Status + ações */}
                    <div className="flex items-center flex-wrap gap-2.5 shrink-0 self-end md:self-center">
                      <StatusBadge status={ag.status} />

                      {!encerrado && (
                        <div className="flex flex-wrap gap-2">
                          {ag.status === 'PENDENTE' && (
                            <Button
                              variant="success"
                              size="sm"
                              disabled={updatingIds[ag.id]}
                              onClick={() => alterarStatus(ag.id, 'CONFIRMADO')}
                            >
                              Confirmar
                            </Button>
                          )}
                          <Button
                            size="sm"
                            disabled={updatingIds[ag.id]}
                            onClick={() => alterarStatus(ag.id, 'CONCLUIDO')}
                          >
                            Concluir
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={updatingIds[ag.id]}
                            onClick={() => alterarStatus(ag.id, 'FALTOU')}
                            title="Cliente não compareceu"
                          >
                            Faltou
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={updatingIds[ag.id]}
                            onClick={() => alterarStatus(ag.id, 'CANCELADO')}
                          >
                            Cancelar
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
