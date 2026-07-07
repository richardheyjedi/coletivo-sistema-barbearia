import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Scissors, X, RefreshCw, Sparkles, User, Award, ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Agendamento, Usuario } from '../types';

interface DashboardClienteProps {
  token: string;
  usuario: Usuario;
  onNavigateToSchedule?: () => void;
}

export default function DashboardCliente({ token, usuario, onNavigateToSchedule }: DashboardClienteProps) {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [cancelingId, setCancelingId] = useState<string | null>(null);

  const carregarDados = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/agendamentos', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAgendamentos(data);
      } else {
        throw new Error('Falha ao carregar agendamentos.');
      }
    } catch (err: any) {
      setError(err.message || 'Erro de conexão.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, [token]);

  const cancelarAgendamento = async (id: string) => {
    if (!window.confirm('Tem certeza de que deseja cancelar este agendamento?')) {
      return;
    }

    setCancelingId(id);
    setError('');
    setSuccess('');

    // Optimistic Update
    const originalAgendamentos = [...agendamentos];
    setAgendamentos((prev) =>
      prev.map((ag) => (ag.id === id ? { ...ag, status: 'CANCELADO' } : ag))
    );

    try {
      const res = await fetch(`/api/agendamentos/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: 'CANCELADO' }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao cancelar o agendamento.');
      }

      setSuccess('Agendamento cancelado com sucesso!');
    } catch (err: any) {
      setError(err.message || 'Erro ao cancelar agendamento.');
      // Rollback
      setAgendamentos(originalAgendamentos);
    } finally {
      setCancelingId(null);
    }
  };

  const hojeStr = new Date().toISOString().split('T')[0];

  // Separar agendamentos em futuros e passados
  const futuros = agendamentos.filter((ag) => {
    const isPast = ag.data < hojeStr || ['CONCLUIDO', 'CANCELADO', 'FALTOU'].includes(ag.status);
    return !isPast;
  });

  const passados = agendamentos.filter((ag) => {
    const isPast = ag.data < hojeStr || ['CONCLUIDO', 'CANCELADO', 'FALTOU'].includes(ag.status);
    return isPast;
  });

  // Métricas
  const concluídos = agendamentos.filter((ag) => ag.status === 'CONCLUIDO');
  const totalInvestido = concluídos.reduce((acc, ag) => acc + (ag.precoPago || ag.servico.preco || 0), 0);
  
  // Próximo agendamento ativo (o mais próximo no tempo)
  const proximoAgendamento = futuros
    .filter((ag) => ['CONFIRMADO', 'PENDENTE'].includes(ag.status))
    .sort((a, b) => {
      const dateA = new Date(`${a.data}T${a.horario}`);
      const dateB = new Date(`${b.data}T${b.horario}`);
      return dateA.getTime() - dateB.getTime();
    })[0];

  // Sistema de Street Cred (Nível de Lealdade baseado no número de cortes concluídos)
  const getStreetCred = (count: number) => {
    if (count >= 10) return { nivel: 'LEGEND MASTER', desc: 'Respeito máximo no Coletivo', cor: 'text-orange-400 border-orange-500/40 bg-orange-500/10' };
    if (count >= 5) return { nivel: 'STREET LEGEND', desc: 'Vanguardista do estilo', cor: 'text-sky-400 border-sky-500/40 bg-sky-500/10' };
    if (count >= 2) return { nivel: 'FREQUENT VISITOR', desc: 'Mantendo o visual alinhado', cor: 'text-amber-450 border-amber-500/40 bg-amber-500/10' };
    return { nivel: 'NEWBIE IN TOWN', desc: 'Primeiros passos no visual', cor: 'text-neutral-400 border-neutral-700 bg-neutral-800/30' };
  };

  const cred = getStreetCred(concluídos.length);

  return (
    <div className="space-y-8 selection:bg-orange-500 selection:text-black">
      
      {/* CABEÇALHO COM VIBE STREET */}
      <div className="p-6 sm:p-8 bg-gradient-to-r from-[#111111] via-[#161616] to-[#0D0D0D] border border-[#222222] rounded-2xl relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none select-none">
          <Scissors className="h-44 w-44 rotate-45 text-orange-500" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-black tracking-widest uppercase text-orange-500 bg-orange-500/10 border border-orange-500/30 px-2.5 py-0.5 rounded-md">
                CLIENT DASHBOARD
              </span>
              <span className={`text-[9px] font-black tracking-widest uppercase border px-2.5 py-0.5 rounded-md ${cred.cor}`}>
                ⚡ {cred.nivel}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase font-display">
              SALVE, {usuario.nome.split(' ')[0]}!
            </h2>
            <p className="text-xs text-neutral-400 max-w-xl leading-relaxed">
              Mantenha seu corte em dia e seu estilo alinhado. Aqui você acompanha sua jornada, seus cortes realizados e gerencia seus horários ativos no Coletivo.
            </p>
          </div>
          {onNavigateToSchedule && (
            <button
              onClick={onNavigateToSchedule}
              className="px-5 py-3 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-black font-black uppercase tracking-widest text-[10px] sm:text-xs rounded-xl transition duration-200 flex items-center gap-2 shadow-lg shadow-orange-500/15 shrink-0 cursor-pointer"
            >
              <Calendar className="h-4 w-4 stroke-[3px]" /> Agendar Novo Horário
            </button>
          )}
        </div>
      </div>

      {/* FEEDBACK NOTIFICATION */}
      {success && (
        <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl flex items-center gap-3 text-xs text-orange-400 shadow-md">
          <CheckCircle2 className="h-5 w-5 text-orange-500 shrink-0" />
          <span className="font-bold">{success}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3 text-xs text-red-400 shadow-md">
          <AlertTriangle className="h-5 w-5 text-red-500 shrink-0" />
          <span className="font-bold">{error}</span>
        </div>
      )}

      {/* PAINEL DE MÉTRICAS / BENTO GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Próximo Horário */}
        <div className="p-5 bg-[#121212] border border-[#222222] rounded-xl flex items-center gap-4 hover:border-neutral-800 transition shadow-md">
          <div className="p-3 bg-orange-500/10 border border-orange-500/20 text-orange-500 rounded-lg">
            <Clock className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-neutral-500 font-bold uppercase tracking-widest">PRÓXIMO HORÁRIO</span>
            <div className="text-xs font-black text-white font-mono">
              {proximoAgendamento ? `${proximoAgendamento.data.split('-').reverse().join('/')} às ${proximoAgendamento.horario}` : 'NENHUM AGENDADO'}
            </div>
            {proximoAgendamento && (
              <p className="text-[10px] text-neutral-400 font-semibold">{proximoAgendamento.servico.nome} com {proximoAgendamento.barbeiro.usuario.nome}</p>
            )}
          </div>
        </div>

        {/* Serviços Concluídos */}
        <div className="p-5 bg-[#121212] border border-[#222222] rounded-xl flex items-center gap-4 hover:border-neutral-800 transition shadow-md">
          <div className="p-3 bg-sky-500/10 border border-sky-500/20 text-sky-400 rounded-lg">
            <Scissors className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-neutral-500 font-bold uppercase tracking-widest">CORTES FEITOS</span>
            <div className="text-lg font-black text-white font-mono">{concluídos.length}</div>
            <p className="text-[10px] text-neutral-400 font-semibold">Cortes realizados no Coletivo</p>
          </div>
        </div>

        {/* Investimento Total */}
        <div className="p-5 bg-[#121212] border border-[#222222] rounded-xl flex items-center gap-4 hover:border-neutral-800 transition shadow-md">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg">
            <Award className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-neutral-500 font-bold uppercase tracking-widest">TOTAL INVESTIDO</span>
            <div className="text-lg font-black text-white font-mono">R$ {totalInvestido.toFixed(2)}</div>
            <p className="text-[10px] text-neutral-400 font-semibold">Valor em serviços concluídos</p>
          </div>
        </div>

        {/* Street Cred Status */}
        <div className="p-5 bg-[#121212] border border-[#222222] rounded-xl flex items-center gap-4 hover:border-neutral-800 transition shadow-md">
          <div className="p-3 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-lg">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-neutral-500 font-bold uppercase tracking-widest">LEALDADE COLETIVO</span>
            <div className="text-xs font-black text-white uppercase">{cred.nivel}</div>
            <p className="text-[10px] text-neutral-400 font-semibold">{cred.desc}</p>
          </div>
        </div>

      </div>

      {/* GRID DE AGENDAMENTOS FUTUROS E PASSADOS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* SEÇÃO ESQUERDA: PRÓXIMOS AGENDAMENTOS (7 COLS) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex justify-between items-center border-b border-[#222222] pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-orange-500" />
              <h3 className="font-black text-white uppercase tracking-wider text-xs sm:text-sm">
                Próximos Horários Ativos ({futuros.length})
              </h3>
            </div>
            {loading && <RefreshCw className="h-3.5 w-3.5 text-neutral-500 animate-spin" />}
          </div>

          {loading ? (
            <div className="p-12 text-center text-neutral-500 text-xs italic flex items-center justify-center gap-2 bg-[#121212] border border-[#222222] rounded-2xl">
              <RefreshCw className="h-4 w-4 animate-spin text-orange-500" /> Carregando seus compromissos...
            </div>
          ) : futuros.length === 0 ? (
            <div className="p-10 text-center text-neutral-500 text-xs italic bg-[#121212]/50 border border-[#222222] border-dashed rounded-2xl flex flex-col items-center justify-center gap-3">
              <p>Nenhum agendamento ativo para os próximos dias.</p>
              {onNavigateToSchedule && (
                <button
                  onClick={onNavigateToSchedule}
                  className="px-4 py-2 bg-[#161616] hover:bg-[#222222] border border-[#2E2E2E] hover:border-orange-500/20 text-orange-400 hover:text-orange-350 text-[10px] font-black uppercase tracking-wider rounded-xl transition cursor-pointer"
                >
                  Marcar Horário Agora
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {futuros.map((ag) => {
                const dataFormatada = ag.data.split('-').reverse().join('/');
                const isPendente = ag.status === 'PENDENTE';
                const isConfirmado = ag.status === 'CONFIRMADO';
                const canCancel = isPendente || isConfirmado; // permitindo o cancelamento de agendamentos futuros pendentes/confirmados

                return (
                  <div
                    key={ag.id}
                    className="group bg-[#111111] border border-[#222222] hover:border-orange-500/20 rounded-2xl overflow-hidden shadow-md transition-all duration-300 relative flex flex-col sm:flex-row items-stretch"
                  >
                    
                    {/* TICKET TEAR-OFF EFFECT (STREETWEAR INSPIRED) */}
                    <div className="bg-[#141414] border-r-0 sm:border-r border-b sm:border-b-0 border-[#222222] border-dashed px-5 py-4 sm:py-6 flex sm:flex-col justify-between sm:justify-center items-center gap-2 shrink-0 text-center">
                      <div className="font-mono text-orange-500 font-black text-lg">
                        {ag.horario}
                      </div>
                      <div className="font-mono text-[9px] text-neutral-400 font-black uppercase tracking-widest bg-neutral-800/40 border border-neutral-700/50 px-2 py-0.5 rounded">
                        {dataFormatada}
                      </div>
                      <div className="hidden sm:block text-[8px] text-neutral-600 font-mono select-none tracking-tight">
                        • • • • • • •
                      </div>
                    </div>

                    {/* MAIN CONTENT OF THE CARD */}
                    <div className="p-5 flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider border ${
                              isConfirmado
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-sm'
                                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            }`}
                          >
                            {ag.status}
                          </span>
                          <span className="text-[10px] text-neutral-500 font-mono font-bold">
                            #{ag.id.substring(0, 8).toUpperCase()}
                          </span>
                        </div>

                        <h4 className="font-black text-white text-sm sm:text-base tracking-tight uppercase">
                          {ag.servico.nome}
                        </h4>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-neutral-400 font-semibold uppercase">
                          <span>Profissional: <b className="text-neutral-200">{ag.barbeiro.usuario.nome}</b></span>
                          <span className="text-neutral-700">•</span>
                          <span>Preço: <b className="text-orange-500 font-mono font-bold">R$ {ag.servico.preco.toFixed(2)}</b></span>
                          <span className="text-neutral-700">•</span>
                          <span>⏱ {ag.servico.duracao} min</span>
                        </div>

                        {ag.observacoes && (
                          <p className="text-[10px] text-neutral-500 italic font-medium bg-[#161616]/60 border border-[#222222] px-2.5 py-1.5 rounded-lg mt-1 max-w-md">
                            Nota: {ag.observacoes}
                          </p>
                        )}
                      </div>

                      {/* CANCEL ACTION */}
                      <div className="flex items-center sm:justify-end">
                        {canCancel ? (
                          <button
                            onClick={() => cancelarAgendamento(ag.id)}
                            disabled={cancelingId === ag.id}
                            className="px-4 py-2 bg-[#1C1313] hover:bg-red-500/10 border border-red-500/15 hover:border-red-500/30 text-red-400 hover:text-red-350 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                          >
                            {cancelingId === ag.id ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              <X className="h-3 w-3 stroke-[2.5px]" />
                            )}
                            Desmarcar
                          </button>
                        ) : (
                          <span className="text-[9px] text-neutral-600 font-black uppercase tracking-wider">
                            Irreversível
                          </span>
                        )}
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* SEÇÃO DIREITA: HISTÓRICO DE SERVIÇOS (5 COLS) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex justify-between items-center border-b border-[#222222] pb-3">
            <div className="flex items-center gap-2">
              <Scissors className="h-4.5 w-4.5 text-neutral-400" />
              <h3 className="font-black text-neutral-400 uppercase tracking-wider text-xs sm:text-sm">
                Histórico de Cortes ({passados.length})
              </h3>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-neutral-500 text-xs italic bg-[#121212] border border-[#222222] rounded-2xl">
              Carregando histórico...
            </div>
          ) : passados.length === 0 ? (
            <div className="p-10 text-center text-neutral-500 text-xs italic bg-[#121212]/30 border border-[#222222] border-dashed rounded-2xl">
              Nenhum serviço realizado anteriormente.
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {passados.map((ag) => {
                const dataFormatada = ag.data.split('-').reverse().join('/');
                const isConcluido = ag.status === 'CONCLUIDO';
                const isCancelado = ag.status === 'CANCELADO';
                const isFaltou = ag.status === 'FALTOU';

                return (
                  <div
                    key={ag.id}
                    className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition ${
                      isConcluido
                        ? 'bg-[#121212] border-[#222222]/80 hover:border-neutral-800'
                        : isCancelado
                        ? 'bg-[#121212]/40 border-[#222222]/50 opacity-50 line-through'
                        : 'bg-[#121212]/50 border-red-500/10 opacity-60'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-neutral-400 font-bold">
                          {dataFormatada}
                        </span>
                        <span className="text-neutral-600">•</span>
                        <span className="font-mono text-[10px] text-neutral-400 font-bold">
                          {ag.horario}
                        </span>
                        <span className="text-neutral-600">•</span>
                        <span
                          className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                            isConcluido
                              ? 'bg-orange-500/15 text-orange-400 border-orange-500/30'
                              : isCancelado
                              ? 'bg-neutral-800 text-neutral-400 border-neutral-750'
                              : 'bg-rose-950/20 text-rose-400 border-rose-500/20'
                          }`}
                        >
                          {ag.status}
                        </span>
                      </div>
                      
                      <h5 className="font-bold text-white text-xs uppercase tracking-tight">
                        {ag.servico.nome}
                      </h5>
                      <p className="text-[10px] text-neutral-500 font-bold uppercase">
                        Com {ag.barbeiro.usuario.nome}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono font-black text-neutral-300 text-xs">
                        R$ {(ag.precoPago || ag.servico.preco || 0).toFixed(2)}
                      </div>
                      <span className="text-[8px] text-neutral-500 font-semibold tracking-wider font-mono">
                        {ag.servico.duracao} min
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
