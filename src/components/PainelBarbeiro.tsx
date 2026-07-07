import React, { useState, useEffect } from 'react';
import { Calendar, Clock, DollarSign, RefreshCw, Scissors } from 'lucide-react';
import { Agendamento } from '../types';

interface PainelBarbeiroProps {
  token: string;
  barbeiroPerfilId: string;
  nomeBarbeiro: string;
}

export default function PainelBarbeiro({ token, barbeiroPerfilId, nomeBarbeiro }: PainelBarbeiroProps) {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dataSelecionada, setDataSelecionada] = useState(new Date().toISOString().split('T')[0]);
  const [updatingIds, setUpdatingIds] = useState<Record<string, boolean>>({});

  const carregarAgenda = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/agendamentos?data=${dataSelecionada}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Falha ao carregar agendamentos.');
      const data = await res.json();
      setAgendamentos(data);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar dados da agenda.');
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
    const originalAgendamentos = [...agendamentos];

    // Optimistic status update for instant visual feedback and stats recalculation
    setUpdatingIds((prev) => ({ ...prev, [id]: true }));
    setAgendamentos((prev) =>
      prev.map((ag) => (ag.id === id ? { ...ag, status: novoStatus } : ag))
    );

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
        alert(data.error || 'Erro ao atualizar status.');
        // Rollback state to original
        setAgendamentos(originalAgendamentos);
        return;
      }
    } catch (err) {
      alert('Erro de conexão ao atualizar status.');
      // Rollback state to original
      setAgendamentos(originalAgendamentos);
    } finally {
      setUpdatingIds((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
    }
  };

  // Estatísticas Rápidas do Dia do Barbeiro
  const agendamentosAtivos = agendamentos.filter((a) => ['CONFIRMADO', 'CONCLUIDO'].includes(a.status));
  const faturamentoEstimado = agendamentosAtivos.reduce((s, a) => s + (a.precoPago || a.servico.preco || 0), 0);
  const totalConcluido = agendamentos.filter((a) => a.status === 'CONCLUIDO').length;

  return (
    <div className="space-y-6 selection:bg-orange-500 selection:text-black">
      
      {/* HEADER WIDGETS DO DIA */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Atendimentos do Dia */}
        <div className="bg-[#121212] border border-[#222222] p-5 rounded-xl flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[9px] text-neutral-400 font-black uppercase tracking-widest">Cortes Marcados</span>
            <h4 className="text-2xl font-black mt-1 text-white">{agendamentosAtivos.length}</h4>
            <p className="text-[10px] text-neutral-500 mt-1 font-bold uppercase tracking-wider">{totalConcluido} CONCLUÍDOS</p>
          </div>
          <div className="p-3 bg-[#1A1A1A] border border-[#262626] rounded-xl text-orange-500 shadow-md">
            <Scissors className="h-5 w-5" />
          </div>
        </div>

        {/* Faturamento Estimado */}
        <div className="bg-[#121212] border border-[#222222] p-5 rounded-xl flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[9px] text-neutral-400 font-black uppercase tracking-widest">Retorno do Dia</span>
            <h4 className="text-2xl font-black mt-1 text-orange-500">R$ {faturamentoEstimado.toFixed(2)}</h4>
            <p className="text-[10px] text-neutral-500 mt-1 font-bold uppercase tracking-wider">CONFIRMADOS/CONCLUÍDOS</p>
          </div>
          <div className="p-3 bg-[#1A1A1A] border border-[#262626] rounded-xl text-orange-500 shadow-md">
            <DollarSign className="h-5 w-5" />
          </div>
        </div>

        {/* Seletor de Data */}
        <div className="bg-[#121212] border border-[#222222] p-5 rounded-xl space-y-2 shadow-lg">
          <span className="text-[9px] text-neutral-400 font-black uppercase tracking-widest block">Calendário de Escala</span>
          <div className="flex items-center gap-2 bg-[#1A1A1A] px-3.5 py-2.5 rounded-xl border border-[#262626] text-xs transition focus-within:border-orange-500">
            <Calendar className="h-4 w-4 text-orange-500" />
            <input
              type="date"
              value={dataSelecionada}
              onChange={(e) => setDataSelecionada(e.target.value)}
              className="bg-transparent focus:outline-none text-white w-full font-mono font-bold cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* AGENDA DIÁRIA */}
      <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex justify-between items-center border-b border-[#222222] pb-3">
          <h4 className="font-black text-white text-xs flex items-center gap-2 uppercase tracking-widest">
            <Clock className="h-4 w-4 text-orange-500" />
            Agenda — {nomeBarbeiro} ({dataSelecionada.split('-').reverse().join('/')})
          </h4>
          <button
            onClick={carregarAgenda}
            className="p-2 bg-[#1A1A1A] hover:bg-[#222222] rounded-xl border border-[#262626] text-neutral-400 hover:text-orange-500 transition shadow-sm cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-red-400 text-xs font-semibold">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-neutral-500 text-xs flex justify-center items-center gap-2 font-semibold">
            <RefreshCw className="animate-spin h-4 w-4 text-orange-500" /> Atualizando agenda...
          </div>
        ) : agendamentos.length === 0 ? (
          <div className="text-center py-12 text-neutral-500 text-xs italic">
            Nenhum agendamento marcado para esta data.
          </div>
        ) : (
          <div className="space-y-3">
            {agendamentos.map((ag) => (
              <div
                key={ag.id}
                className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 ease-in-out ${
                  ag.status === 'CONCLUIDO'
                    ? 'bg-[#1A1A1A]/40 border-[#222222] opacity-60'
                    : ag.status === 'CANCELADO'
                    ? 'bg-[#1A1A1A]/20 border-[#222222] opacity-40 line-through'
                    : ag.status === 'FALTOU'
                    ? 'bg-[#1A1A1A]/50 border-red-500/10 opacity-70'
                    : ag.status === 'CONFIRMADO'
                    ? 'bg-[#1A1A1A] border-sky-500/10 shadow-sky-500/5 shadow-md'
                    : 'bg-[#1A1A1A] border-[#222222] hover:border-orange-500/20 shadow-md'
                }`}
              >
                
                {/* Info Cliente e Horário */}
                <div className="flex items-start gap-4">
                  <div className="bg-[#121212] border border-[#262626] text-orange-500 font-mono font-black text-center px-4 py-2.5 rounded-xl shrink-0 shadow-sm">
                    <span className="block text-sm">{ag.horario}</span>
                    <span className="block text-[8px] text-neutral-500 uppercase tracking-widest font-black mt-0.5">Hora</span>
                  </div>
                  
                  <div className="space-y-1.5">
                    <h5 className="font-bold text-white text-xs">{ag.cliente.nome}</h5>
                    <p className="text-[10px] text-neutral-400 font-mono font-semibold">📞 {ag.cliente.telefone || 'Sem telefone'}</p>
                    <div className="flex items-center flex-wrap gap-2 pt-1">
                      <span className="text-[8px] font-black text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded uppercase tracking-wider">{ag.servico.nome}</span>
                      <span className="text-neutral-600">•</span>
                      <span className="text-[10px] text-neutral-400 font-semibold font-sans">⏱ {ag.servico.duracao} min</span>
                      <span className="text-neutral-600">•</span>
                      <span className="text-[10px] text-orange-500 font-black font-sans">R$ {ag.servico.preco.toFixed(2)}</span>
                    </div>
                    {ag.observacoes && (
                      <div className="bg-[#121212] border border-[#222222] p-2.5 rounded-xl text-[10px] text-neutral-400 italic">
                        Obs: "{ag.observacoes}"
                      </div>
                    )}
                  </div>
                </div>

                {/* Status e Ações */}
                <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                  <span
                    className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider border flex items-center gap-1.5 transition-all duration-300 ${
                      ag.status === 'CONCLUIDO'
                        ? 'bg-orange-500/15 text-orange-400 border border-orange-500/30'
                        : ag.status === 'CONFIRMADO'
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : ag.status === 'PENDENTE'
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        : ag.status === 'FALTOU'
                        ? 'bg-rose-950/20 text-rose-400 border border-rose-500/20'
                        : 'bg-red-500/10 text-red-400 border border-red-500/20'
                    }`}
                  >
                    {updatingIds[ag.id] && (
                      <RefreshCw className="animate-spin h-2.5 w-2.5 text-orange-500 shrink-0" />
                    )}
                    {ag.status}
                  </span>

                  {ag.status !== 'CONCLUIDO' && ag.status !== 'CANCELADO' && (
                    <div className="flex gap-2">
                      {ag.status === 'PENDENTE' && (
                        <button
                          disabled={updatingIds[ag.id]}
                          onClick={() => alterarStatus(ag.id, 'CONFIRMADO')}
                          className={`px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-black rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer shadow-md ${
                            updatingIds[ag.id] ? 'opacity-50 cursor-not-allowed' : ''
                          }`}
                        >
                          Confirmar
                        </button>
                      )}
                      <button
                        disabled={updatingIds[ag.id]}
                        onClick={() => alterarStatus(ag.id, 'CONCLUIDO')}
                        className={`px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-black rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer shadow-md ${
                          updatingIds[ag.id] ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      >
                        Concluir
                      </button>
                      <button
                        disabled={updatingIds[ag.id]}
                        onClick={() => alterarStatus(ag.id, 'FALTOU')}
                        className={`px-3 py-1.5 bg-[#121212] hover:bg-[#1A1A1A] border border-[#262626] text-red-400 hover:text-red-350 rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
                          updatingIds[ag.id] ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                        title="Falta de comparência"
                      >
                        Faltou
                      </button>
                      <button
                        disabled={updatingIds[ag.id]}
                        onClick={() => alterarStatus(ag.id, 'CANCELADO')}
                        className={`px-3 py-1.5 bg-[#121212] hover:bg-[#1A1A1A] border border-red-500/20 text-red-400 hover:text-red-350 rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
                          updatingIds[ag.id] ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
