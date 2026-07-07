import React, { useState, useEffect } from 'react';
import { Calendar, Clock, MessageSquare, Check, Sparkles, RefreshCw, X, BellRing } from 'lucide-react';
import { Barbeiro, Servico, Agendamento } from '../types';

interface AgendamentoOnlineProps {
  token: string;
}

export default function AgendamentoOnline({ token }: AgendamentoOnlineProps) {
  const [barbeiros, setBarbeiros] = useState<Barbeiro[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Estados do Agendador (Wizard)
  const [selectedBarbeiro, setSelectedBarbeiro] = useState<Barbeiro | null>(null);
  const [selectedServico, setSelectedServico] = useState<Servico | null>(null);
  const [dataSelecionada, setDataSelecionada] = useState('');
  const [slotsLivres, setSlotsLivres] = useState<string[]>([]);
  const [selectedHorario, setSelectedHorario] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [carregandoSlots, setCarregandoSlots] = useState(false);

  // Histórico de Agendamentos do Cliente
  const [meusAgendamentos, setMeusAgendamentos] = useState<Agendamento[]>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [activeTab, setActiveTab] = useState<'agendar' | 'historico'>('agendar');
  const [filterHistorico, setFilterHistorico] = useState<'todos' | 'futuros' | 'passados'>('todos');

  // Controle de Edição de Agendamento
  const [editingAgendamento, setEditingAgendamento] = useState<Agendamento | null>(null);

  // Lembrete Simulado Ativo
  const [notificacaoAtiva, setNotificacaoAtiva] = useState<any | null>(null);

  const carregarBarbeiros = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/barbeiros');
      if (!res.ok) throw new Error('Erro ao listar barbeiros.');
      const data = await res.json();
      setBarbeiros(data);
    } catch (err: any) {
      setError(err.message || 'Falha de conexão.');
    } finally {
      setLoading(false);
    }
  };

  const carregarHistorico = async () => {
    setCarregandoHistorico(true);
    try {
      const res = await fetch('/api/agendamentos', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMeusAgendamentos(data);
      }
    } catch (err) {
      console.error('Erro ao buscar histórico.');
    } finally {
      setCarregandoHistorico(false);
    }
  };

  useEffect(() => {
    carregarBarbeiros();
    carregarHistorico();
  }, []);

  // Recalcular slots sempre que barbeiro, serviço ou data mudarem
  useEffect(() => {
    const buscarSlotsDisponiveis = async () => {
      if (!selectedBarbeiro || !selectedServico || !dataSelecionada) {
        setSlotsLivres([]);
        return;
      }

      setCarregandoSlots(true);
      // Mantém o horário se estiver editando e for o original, senão limpa
      if (!editingAgendamento || editingAgendamento.data !== dataSelecionada || editingAgendamento.barbeiroId !== selectedBarbeiro.id) {
        setSelectedHorario('');
      }

      try {
        const localDate = new Date();
        const year = localDate.getFullYear();
        const month = String(localDate.getMonth() + 1).padStart(2, '0');
        const day = String(localDate.getDate()).padStart(2, '0');
        const localDateStr = `${year}-${month}-${day}`;

        const hours = String(localDate.getHours()).padStart(2, '0');
        const minutes = String(localDate.getMinutes()).padStart(2, '0');
        const localTimeStr = `${hours}:${minutes}`;

        const queryParams = new URLSearchParams({
          barbeiroId: selectedBarbeiro.id,
          servicoId: selectedServico.id,
          data: dataSelecionada,
          clienteData: localDateStr,
          clienteHora: localTimeStr,
        });

        if (editingAgendamento) {
          queryParams.append('ignorarAgendamentoId', editingAgendamento.id);
        }

        const res = await fetch(`/api/agendamentos/slots?${queryParams.toString()}`);
        if (!res.ok) throw new Error('Erro ao buscar slots livres.');
        const data = await res.json();
        
        let slots = data.slots || [];
        // Se estivermos editando o agendamento original na mesma data e barbeiro, reinserir o horário atual se não colidir
        if (editingAgendamento && editingAgendamento.data === dataSelecionada && editingAgendamento.barbeiroId === selectedBarbeiro.id) {
          if (!slots.includes(editingAgendamento.horario)) {
            slots = [...slots, editingAgendamento.horario].sort();
          }
        }
        
        setSlotsLivres(slots);
      } catch (err) {
        setSlotsLivres([]);
      } finally {
        setCarregandoSlots(false);
      }
    };

    buscarSlotsDisponiveis();
  }, [selectedBarbeiro, selectedServico, dataSelecionada, editingAgendamento]);

  const submeterAgendamento = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedBarbeiro || !selectedServico || !dataSelecionada || !selectedHorario) {
      setError('Por favor, selecione barbeiro, serviço, data e horário.');
      return;
    }

    try {
      const isEditing = !!editingAgendamento;
      const url = isEditing ? `/api/agendamentos/${editingAgendamento.id}` : '/api/agendamentos';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          barbeiroId: selectedBarbeiro.id,
          servicoId: selectedServico.id,
          data: dataSelecionada,
          horario: selectedHorario,
          observacoes: observacoes.trim() || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao realizar agendamento.');
      }

      setSuccess(isEditing ? 'Agendamento remarcado com sucesso!' : 'Agendamento confirmado com sucesso!');
      
      // Ativar lembrete de notificação simulado para o usuário
      const agInfo = data.agendamento;
      setNotificacaoAtiva({
        servico: agInfo.servico.nome,
        barbeiro: agInfo.barbeiro?.usuario?.nome || agInfo.barbeiro?.nome || selectedBarbeiro.nome,
        data: dataSelecionada.split('-').reverse().join('/'),
        horario: selectedHorario,
        canal: agInfo.cliente.telefone ? 'WhatsApp' : 'E-mail',
        destinatario: agInfo.cliente.telefone || agInfo.cliente.email,
      });

      // Resetar form e sair do modo edição
      setEditingAgendamento(null);
      setSelectedBarbeiro(null);
      setSelectedServico(null);
      setDataSelecionada('');
      setSelectedHorario('');
      setObservacoes('');

      // Recarregar histórico
      carregarHistorico();
    } catch (err: any) {
      setError(err.message || 'Erro ao processar agendamento.');
    }
  };

  const cancelarEdicao = () => {
    setEditingAgendamento(null);
    setSelectedBarbeiro(null);
    setSelectedServico(null);
    setDataSelecionada('');
    setSelectedHorario('');
    setObservacoes('');
  };

  const iniciarEdicao = (ag: Agendamento) => {
    setEditingAgendamento(ag);
    const barb = barbeiros.find((b) => b.id === ag.barbeiroId) || null;
    setSelectedBarbeiro(barb);
    const serv = barb?.servicos.find((s) => s.id === ag.servicoId) || ag.servico;
    setSelectedServico(serv);
    setDataSelecionada(ag.data);
    setSelectedHorario(ag.horario);
    setObservacoes(ag.observacoes || '');
    setActiveTab('agendar');
  };

  const cancelarMeuAgendamento = async (id: string) => {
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
        alert(data.error || 'Erro ao cancelar.');
        return;
      }

      // Se cancelou o agendamento que estava sendo editado, limpa o form
      if (editingAgendamento?.id === id) {
        cancelarEdicao();
      }

      carregarHistorico();
    } catch (err) {
      alert('Erro ao cancelar agendamento.');
    }
  };

  const hojeMinStr = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-6 selection:bg-orange-500 selection:text-black">
      
      {/* SELETOR DE ABAS */}
      <div className="flex border-b border-[#222222] text-[10px] sm:text-xs gap-2">
        <button
          onClick={() => setActiveTab('agendar')}
          className={`py-3 px-5 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
            activeTab === 'agendar'
              ? 'border-orange-500 text-orange-500'
              : 'border-transparent text-neutral-500 hover:text-white'
          }`}
        >
          {editingAgendamento ? 'Alterar Horário' : 'Novo Agendamento Online'}
        </button>
        <button
          onClick={() => {
            setActiveTab('historico');
            carregarHistorico();
          }}
          className={`py-3 px-5 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
            activeTab === 'historico'
              ? 'border-orange-500 text-orange-500'
              : 'border-transparent text-neutral-500 hover:text-white'
          }`}
        >
          Meus Agendamentos ({meusAgendamentos.filter((a) => ['CONFIRMADO', 'PENDENTE'].includes(a.status)).length} Ativos)
        </button>
      </div>

      {/* AVISO DE EDIÇÃO ATIVA */}
      {editingAgendamento && activeTab === 'agendar' && (
        <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-lg text-xs">
          <div className="space-y-1">
            <span className="text-[8px] font-black text-orange-400 tracking-widest uppercase bg-orange-500/20 border border-orange-500/30 px-2 py-0.5 rounded">Rescheduling</span>
            <p className="font-bold text-white">Você está remarcando uma reserva!</p>
            <p className="text-neutral-400">
              Horário original: <span className="font-mono text-orange-500 font-bold">{editingAgendamento.data.split('-').reverse().join('/')} às {editingAgendamento.horario}</span> com {editingAgendamento.barbeiro?.usuario?.nome || 'barbeiro'}.
            </p>
          </div>
          <button
            onClick={cancelarEdicao}
            className="px-3.5 py-1.5 bg-[#1A1A1A] hover:bg-neutral-800 border border-[#262626] text-neutral-300 hover:text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition cursor-pointer"
          >
            Desistir de Alterar
          </button>
        </div>
      )}

      {/* MODAL SIMULADO DE NOTIFICAÇÃO */}
      {notificacaoAtiva && (
        <div className="p-4 bg-orange-950/20 border border-orange-500/30 rounded-xl flex items-start gap-4 shadow-lg transition duration-500 text-xs relative">
          <button
            onClick={() => setNotificacaoAtiva(null)}
            className="absolute top-2.5 right-2.5 p-1 bg-[#1A1A1A] hover:bg-[#222222] border border-[#262626] text-neutral-400 hover:text-white rounded-xl cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <div className="p-3 bg-[#1A1A1A] border border-[#262626] rounded-xl text-orange-500 shrink-0">
            <BellRing className="h-5 w-5" />
          </div>
          <div className="space-y-2 pr-6">
            <span className="text-[8px] font-black text-orange-400 tracking-widest uppercase bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded">Notificação Coletivo</span>
            <p className="font-bold text-white text-xs">Lembrete enviado via {notificacaoAtiva.canal} para {notificacaoAtiva.destinatario}</p>
            <p className="text-neutral-350 leading-relaxed bg-[#121212] p-3 rounded-xl border border-[#222222]">
              "Salve! Seu horário para o serviço <b>{notificacaoAtiva.servico}</b> com o barbeiro <b>{notificacaoAtiva.barbeiro}</b> está confirmado para o dia <b>{notificacaoAtiva.data}</b> às <b>{notificacaoAtiva.horario}</b>. Estaremos te aguardando!"
            </p>
          </div>
        </div>
      )}

      {/* ABA DE NOVO AGENDAMENTO */}
      {activeTab === 'agendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* PAINEL DE SELEÇÃO E CADASTRO */}
          <div className="lg:col-span-2 bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg space-y-6">
            
            {/* FEEDBACKS */}
            {error && (
              <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-red-400 text-xs font-semibold">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 bg-orange-950/20 border border-orange-500/30 rounded-xl text-orange-400 text-xs font-black uppercase tracking-wider">
                {success}
              </div>
            )}

            {/* PASSO 1: ESCOLHER BARBEIRO */}
            <div className="space-y-4 text-xs">
              <h4 className="font-black text-white flex items-center gap-2 uppercase tracking-widest text-[10px]">
                <span className="h-6 w-6 bg-[#1A1A1A] border border-[#262626] rounded-xl flex items-center justify-center text-[10px] text-orange-500 font-black">1</span>
                Selecione o Barbeiro
              </h4>
              {loading ? (
                <div className="text-neutral-500 italic">Buscando profissionais...</div>
              ) : barbeiros.length === 0 ? (
                <div className="text-neutral-500 italic">Nenhum barbeiro ativo disponível no momento.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {barbeiros.map((b) => (
                    <div
                      key={b.id}
                      onClick={() => {
                        setSelectedBarbeiro(b);
                        setSelectedServico(null); // Resetar serviço pois muda por barbeiro
                      }}
                      className={`p-4 rounded-xl border cursor-pointer transition flex items-center gap-4 ${
                        selectedBarbeiro?.id === b.id
                          ? 'bg-[#1A1A1A] border-orange-500 shadow-lg shadow-orange-500/5'
                          : 'bg-[#1A1A1A]/50 border-[#222222] hover:border-orange-500/20'
                      }`}
                    >
                      <div className="h-10 w-10 bg-[#121212] border border-[#262626] rounded-full flex items-center justify-center text-orange-500 font-black text-sm shadow-sm">
                        {b.nome[0].toUpperCase()}
                      </div>
                      <div className="space-y-0.5">
                        <h5 className="font-black text-white">{b.nome}</h5>
                        <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Profissional Coletivo</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* PASSO 2: ESCOLHER SERVIÇO */}
            {selectedBarbeiro && (
              <div className="space-y-4 text-xs border-t border-[#222222] pt-5">
                <h4 className="font-black text-white flex items-center gap-2 uppercase tracking-widest text-[10px]">
                  <span className="h-6 w-6 bg-[#1A1A1A] border border-[#262626] rounded-xl flex items-center justify-center text-[10px] text-orange-500 font-black">2</span>
                  Selecione o Serviço com {selectedBarbeiro.nome}
                </h4>
                {selectedBarbeiro.servicos.length === 0 ? (
                  <p className="text-neutral-500 italic">Este barbeiro ainda não tem serviços vinculados.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedBarbeiro.servicos.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => setSelectedServico(s)}
                        className={`p-4 rounded-xl border cursor-pointer transition flex justify-between items-center ${
                          selectedServico?.id === s.id
                            ? 'bg-[#1A1A1A] border-orange-500 text-orange-400 shadow-lg shadow-orange-500/5'
                            : 'bg-[#1A1A1A]/50 border-[#222222] hover:border-orange-500/20 text-neutral-300'
                        }`}
                      >
                        <div>
                          <p className="font-black text-white">{s.nome}</p>
                          <p className="text-[10px] text-neutral-400 font-sans font-semibold mt-1">⏱ {s.duracao} min</p>
                        </div>
                        <span className="font-sans text-xs font-black text-orange-500">R$ {s.preco.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PASSO 3: ESCOLHER DATA E HORÁRIO */}
            {selectedServico && selectedBarbeiro && (
              <div className="space-y-4 border-t border-[#222222] pt-5 text-xs">
                <h4 className="font-black text-white flex items-center gap-2 uppercase tracking-widest text-[10px]">
                  <span className="h-6 w-6 bg-[#1A1A1A] border border-[#262626] rounded-xl flex items-center justify-center text-[10px] text-orange-500 font-black">3</span>
                  Selecione a Data
                </h4>

                <div className="flex items-center gap-2 bg-[#1A1A1A] px-3.5 py-2.5 rounded-xl border border-[#262626] text-xs w-full sm:w-1/2 shadow-lg focus-within:border-orange-500 transition">
                  <Calendar className="h-4 w-4 text-orange-500" />
                  <input
                    type="date"
                    value={dataSelecionada}
                    min={hojeMinStr}
                    onChange={(e) => setDataSelecionada(e.target.value)}
                    className="bg-transparent focus:outline-none text-white w-full font-mono font-bold cursor-pointer"
                  />
                </div>

                {dataSelecionada && (
                  <div className="space-y-4">
                    <h5 className="font-black text-white flex items-center gap-1.5 uppercase tracking-widest text-[9px]">
                      <Clock className="h-4 w-4 text-orange-500" /> Horários livres ({dataSelecionada.split('-').reverse().join('/')})
                    </h5>

                    {carregandoSlots ? (
                      <p className="text-neutral-500 font-semibold italic">Calculando horários livres na agenda...</p>
                    ) : slotsLivres.length === 0 ? (
                      <div className="p-4 bg-[#1A1A1A] border border-[#222222] text-neutral-400 text-center rounded-xl font-bold">
                        Nenhum slot disponível encontrado para esta data. Selecione outro dia útil (segunda a sábado, respeitando a escala do barbeiro).
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                        {slotsLivres.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSelectedHorario(slot)}
                            className={`p-3 rounded-xl border font-mono text-center font-bold text-xs transition cursor-pointer ${
                              selectedHorario === slot
                                ? 'bg-orange-500 border-orange-500 text-black scale-105 shadow-lg shadow-orange-500/10 font-black'
                                : 'bg-[#1A1A1A] border-[#222222] hover:border-orange-500/30 text-neutral-300'
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* PASSO 4: OBSERVAÇÕES E CONFIRMAR */}
            {selectedHorario && (
              <div className="space-y-4 border-t border-[#222222] pt-5 text-xs">
                <h4 className="font-black text-white flex items-center gap-2 uppercase tracking-widest text-[10px]">
                  <span className="h-6 w-6 bg-[#1A1A1A] border border-[#262626] rounded-xl flex items-center justify-center text-[10px] text-orange-500 font-black">4</span>
                  Instruções ou Observações
                </h4>
                <div className="flex gap-3 bg-[#1A1A1A] border border-[#262626] rounded-xl p-3.5 shadow-lg focus-within:border-orange-500 transition">
                  <MessageSquare className="h-4 w-4 text-neutral-500 shrink-0 mt-1" />
                  <textarea
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    placeholder="Precisa de algum detalhe no corte? Deixe suas especificações aqui..."
                    rows={2}
                    className="w-full bg-transparent focus:outline-none text-white resize-none text-xs placeholder:text-neutral-600 font-semibold"
                  />
                </div>

                <div className="pt-2">
                  <button
                    onClick={submeterAgendamento}
                    className="w-full py-3.5 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-black font-black uppercase tracking-widest text-xs rounded-xl transition duration-200 flex items-center justify-center gap-2 shadow-lg shadow-orange-500/10 cursor-pointer"
                  >
                    <Check className="h-4 w-4 stroke-[3px]" /> {editingAgendamento ? 'Confirmar Alterações de Horário' : 'Finalizar Agendamento no Coletivo'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SIDEBAR COM O RESUMO GERAL */}
          <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg h-fit space-y-4 text-xs">
            <h4 className="font-black text-white flex items-center gap-1.5 uppercase tracking-widest text-[10px]">
              <Sparkles className="h-4 w-4 text-orange-500" />
              Resumo do Atendimento
            </h4>

            <div className="space-y-3.5 bg-[#1A1A1A] p-4 rounded-xl border border-[#222222] shadow-sm text-[10px]">
              <div className="flex justify-between border-b border-[#222222] pb-2 text-neutral-400 font-bold uppercase tracking-wider">
                <span>Barbeiro</span>
                <span className="font-black text-white">{selectedBarbeiro?.nome || '—'}</span>
              </div>
              <div className="flex justify-between border-b border-[#222222] pb-2 text-neutral-400 font-bold uppercase tracking-wider">
                <span>Serviço</span>
                <span className="font-black text-white">{selectedServico?.nome || '—'}</span>
              </div>
              <div className="flex justify-between border-b border-[#222222] pb-2 text-neutral-400 font-bold uppercase tracking-wider">
                <span>Duração</span>
                <span className="font-black text-neutral-300 font-sans">{selectedServico ? `${selectedServico.duracao} min` : '—'}</span>
              </div>
              <div className="flex justify-between border-b border-[#222222] pb-2 text-neutral-400 font-bold uppercase tracking-wider">
                <span>Data</span>
                <span className="font-black text-neutral-300 font-sans">
                  {dataSelecionada ? dataSelecionada.split('-').reverse().join('/') : '—'}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#222222] pb-2 text-neutral-400 font-bold uppercase tracking-wider">
                <span>Horário</span>
                <span className="font-black text-neutral-300 font-sans">{selectedHorario || '—'}</span>
              </div>
              <div className="flex justify-between pt-1.5 text-xs">
                <span className="font-black text-white uppercase tracking-widest">Preço</span>
                <span className="font-black text-orange-500 font-sans text-base">R$ {selectedServico ? selectedServico.preco.toFixed(2) : '0,00'}</span>
              </div>
            </div>

            <div className="bg-[#1A1A1A] border border-[#222222] rounded-xl p-3.5 text-[9px] text-neutral-500 leading-relaxed font-bold uppercase tracking-wider">
              *Nota: Cancelamentos podem ser realizados a qualquer momento através do seu histórico de agendamentos.
            </div>
          </div>
        </div>
      )}

      {/* ABA DE MEU HISTÓRICO DE AGENDAMENTOS */}
      {activeTab === 'historico' && (
        <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex justify-between items-center border-b border-[#222222] pb-3">
            <h4 className="font-black text-white text-xs flex items-center gap-2 uppercase tracking-widest">
              <Clock className="h-4 w-4 text-orange-500" />
              Sua Agenda Pessoal
            </h4>
            <button
              onClick={carregarHistorico}
              className="p-2 bg-[#1A1A1A] hover:bg-[#222222] rounded-xl border border-[#262626] text-neutral-400 hover:text-orange-500 transition shadow-sm cursor-pointer"
              title="Recarregar"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          {carregandoHistorico ? (
            <div className="text-center py-12 text-neutral-500 text-xs flex justify-center items-center gap-2 font-semibold">
              <RefreshCw className="animate-spin h-4 w-4 text-orange-500" /> Buscando histórico...
            </div>
          ) : meusAgendamentos.length === 0 ? (
            <div className="text-center py-12 text-neutral-500 text-xs italic">
              Você ainda não realizou nenhum agendamento.
            </div>
          ) : (() => {
            const hojeStr = new Date().toISOString().split('T')[0];
            
            const countFuturos = meusAgendamentos.filter(ag => {
              const isPast = ag.data < hojeStr || ['CONCLUIDO', 'CANCELADO', 'FALTOU'].includes(ag.status);
              return !isPast;
            }).length;

            const countPassados = meusAgendamentos.filter(ag => {
              const isPast = ag.data < hojeStr || ['CONCLUIDO', 'CANCELADO', 'FALTOU'].includes(ag.status);
              return isPast;
            }).length;

            const agendamentosFiltrados = meusAgendamentos.filter((ag) => {
              const isPast = ag.data < hojeStr || ['CONCLUIDO', 'CANCELADO', 'FALTOU'].includes(ag.status);
              if (filterHistorico === 'futuros') {
                return !isPast;
              }
              if (filterHistorico === 'passados') {
                return isPast;
              }
              return true;
            });

            return (
              <div className="space-y-4">
                {/* SUB-TABS INTERNAS DO CLIENTE */}
                <div className="flex border-b border-[#222222] text-[10px] sm:text-xs gap-1.5 pb-2">
                  <button
                    onClick={() => setFilterHistorico('todos')}
                    className={`py-2 px-3 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
                      filterHistorico === 'todos'
                        ? 'border-orange-500 text-white'
                        : 'border-transparent text-neutral-400 hover:text-white'
                    }`}
                  >
                    Todos ({meusAgendamentos.length})
                  </button>
                  <button
                    onClick={() => setFilterHistorico('futuros')}
                    className={`py-2 px-3 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
                      filterHistorico === 'futuros'
                        ? 'border-orange-500 text-white'
                        : 'border-transparent text-neutral-400 hover:text-white'
                    }`}
                  >
                    Próximos ({countFuturos})
                  </button>
                  <button
                    onClick={() => setFilterHistorico('passados')}
                    className={`py-2 px-3 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
                      filterHistorico === 'passados'
                        ? 'border-orange-500 text-white'
                        : 'border-transparent text-neutral-400 hover:text-white'
                    }`}
                  >
                    Histórico Passado ({countPassados})
                  </button>
                </div>

                {agendamentosFiltrados.length === 0 ? (
                  <div className="text-center py-10 text-neutral-500 text-xs italic">
                    Nenhum agendamento encontrado para o período selecionado ({filterHistorico === 'futuros' ? 'Próximos' : filterHistorico === 'passados' ? 'Histórico Passado' : 'Todos'}).
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    {agendamentosFiltrados.map((ag) => {
                      const dataFormatada = ag.data.split('-').reverse().join('/');
                      const isPast = ag.data < hojeStr || ['CONCLUIDO', 'CANCELADO', 'FALTOU'].includes(ag.status);
                      const ativo = ['CONFIRMADO', 'PENDENTE'].includes(ag.status) && !isPast;

                      return (
                        <div
                          key={ag.id}
                          className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition ${
                            ag.status === 'CONCLUIDO'
                              ? 'bg-[#1A1A1A]/40 border-[#222222] opacity-70'
                              : ag.status === 'CANCELADO'
                              ? 'bg-[#1A1A1A]/20 border-[#222222] opacity-40 line-through'
                              : isPast
                              ? 'bg-[#1A1A1A]/30 border-[#222222] opacity-60'
                              : 'bg-[#1A1A1A] border-[#222222] hover:border-orange-500/20 shadow-md'
                          }`}
                        >
                          
                          {/* Info Horário e Detalhes */}
                          <div className="flex items-start gap-4">
                            <div className="bg-[#121212] border border-[#262626] text-orange-500 font-mono font-black text-center px-4 py-2.5 rounded-xl shrink-0 shadow-sm">
                              <span className="block text-sm">{ag.horario}</span>
                              <span className="block text-[8px] text-neutral-500 uppercase tracking-widest mt-0.5">{dataFormatada}</span>
                            </div>

                            <div className="space-y-1.5">
                              <h5 className="font-bold text-white text-xs">{ag.servico.nome}</h5>
                              <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Profissional: <b>{ag.barbeiro.usuario.nome}</b></p>
                              <div className="flex items-center gap-3 pt-1">
                                <span className="text-[10px] text-neutral-400 font-sans font-semibold">⏱ {ag.servico.duracao} min</span>
                                <span className="text-neutral-600">•</span>
                                <span className="text-[10px] text-orange-500 font-black font-sans">R$ {ag.servico.preco.toFixed(2)}</span>
                                {isPast && ag.status === 'CONCLUIDO' && (
                                  <>
                                    <span className="text-neutral-600">•</span>
                                    <span className="text-[8px] bg-orange-500/10 text-orange-400 px-1.5 py-0.5 rounded font-black uppercase tracking-widest">Realizado</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Status e Ações */}
                          <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider border ${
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

                            {ativo && (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => iniciarEdicao(ag)}
                                  className="px-3 py-1.5 bg-[#121212] hover:bg-orange-500/10 border border-orange-500/20 text-orange-400 hover:text-orange-300 rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer"
                                >
                                  Alterar
                                </button>
                                <button
                                  onClick={() => cancelarMeuAgendamento(ag.id)}
                                  className="px-3 py-1.5 bg-[#121212] hover:bg-red-500/10 border border-red-500/20 text-red-400 hover:text-red-350 rounded-lg text-[10px] font-black uppercase tracking-wider transition cursor-pointer"
                                >
                                  Desmarcar
                                </button>
                              </div>
                            )}
                          </div>

                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

    </div>
  );
}
