import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MessageSquare,
  Check,
  RefreshCw,
  X,
  CheckCircle2,
  Scissors,
  User,
} from 'lucide-react';
import { Barbeiro, Servico, Agendamento } from '../types';
import { Alert, Button, Card, CardHeader, EmptyState, Loading, StatusBadge } from './ui';
import { formatarData, formatarPreco, hojeLocal, horaLocal } from '../lib/datas';

interface AgendamentoOnlineProps {
  token: string;
}

interface ConfirmacaoInfo {
  servico: string;
  barbeiro: string;
  data: string;
  horario: string;
  preco: number;
  remarcado: boolean;
}

function PassoTitulo({ numero, children }: { numero: number; children: React.ReactNode }) {
  return (
    <h4 className="font-black text-white flex items-center gap-2.5 uppercase tracking-widest text-[10px]">
      <span className="h-6 w-6 bg-orange-500/10 border border-orange-500/30 rounded-lg flex items-center justify-center text-[10px] text-orange-500 font-black shrink-0">
        {numero}
      </span>
      {children}
    </h4>
  );
}

export default function AgendamentoOnline({ token }: AgendamentoOnlineProps) {
  const [barbeiros, setBarbeiros] = useState<Barbeiro[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Wizard de agendamento
  const [selectedBarbeiro, setSelectedBarbeiro] = useState<Barbeiro | null>(null);
  const [selectedServico, setSelectedServico] = useState<Servico | null>(null);
  const [dataSelecionada, setDataSelecionada] = useState('');
  const [slotsLivres, setSlotsLivres] = useState<string[]>([]);
  const [selectedHorario, setSelectedHorario] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [carregandoSlots, setCarregandoSlots] = useState(false);
  const [enviando, setEnviando] = useState(false);

  // Histórico do usuário
  const [meusAgendamentos, setMeusAgendamentos] = useState<Agendamento[]>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [activeTab, setActiveTab] = useState<'agendar' | 'historico'>('agendar');
  const [filterHistorico, setFilterHistorico] = useState<'todos' | 'futuros' | 'passados'>('todos');

  // Edição de agendamento existente
  const [editingAgendamento, setEditingAgendamento] = useState<Agendamento | null>(null);

  // Confirmação do último agendamento realizado
  const [confirmacao, setConfirmacao] = useState<ConfirmacaoInfo | null>(null);

  const carregarBarbeiros = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/barbeiros');
      if (!res.ok) throw new Error('Erro ao listar os barbeiros.');
      setBarbeiros(await res.json());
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
        setMeusAgendamentos(await res.json());
      }
    } catch {
      // silencioso: o histórico tenta de novo no clique da aba
    } finally {
      setCarregandoHistorico(false);
    }
  };

  useEffect(() => {
    carregarBarbeiros();
    carregarHistorico();
  }, []);

  // Recalcular slots quando barbeiro, serviço ou data mudarem
  useEffect(() => {
    const buscarSlotsDisponiveis = async () => {
      if (!selectedBarbeiro || !selectedServico || !dataSelecionada) {
        setSlotsLivres([]);
        return;
      }

      setCarregandoSlots(true);
      // Mantém o horário se estiver editando o mesmo dia/barbeiro; senão limpa
      if (
        !editingAgendamento ||
        editingAgendamento.data !== dataSelecionada ||
        editingAgendamento.barbeiroId !== selectedBarbeiro.id
      ) {
        setSelectedHorario('');
      }

      try {
        const queryParams = new URLSearchParams({
          barbeiroId: selectedBarbeiro.id,
          servicoId: selectedServico.id,
          data: dataSelecionada,
          clienteData: hojeLocal(),
          clienteHora: horaLocal(),
        });

        if (editingAgendamento) {
          queryParams.append('ignorarAgendamentoId', editingAgendamento.id);
        }

        const res = await fetch(`/api/agendamentos/slots?${queryParams.toString()}`);
        if (!res.ok) throw new Error('Erro ao buscar os horários livres.');
        const data = await res.json();

        let slots: string[] = data.slots || [];
        // Ao editar no mesmo dia/barbeiro, reinsere o horário original na grade
        if (
          editingAgendamento &&
          editingAgendamento.data === dataSelecionada &&
          editingAgendamento.barbeiroId === selectedBarbeiro.id &&
          !slots.includes(editingAgendamento.horario)
        ) {
          slots = [...slots, editingAgendamento.horario].sort();
        }

        setSlotsLivres(slots);
      } catch {
        setSlotsLivres([]);
      } finally {
        setCarregandoSlots(false);
      }
    };

    buscarSlotsDisponiveis();
  }, [selectedBarbeiro, selectedServico, dataSelecionada, editingAgendamento]);

  const limparFormulario = () => {
    setEditingAgendamento(null);
    setSelectedBarbeiro(null);
    setSelectedServico(null);
    setDataSelecionada('');
    setSelectedHorario('');
    setObservacoes('');
  };

  const submeterAgendamento = async () => {
    setError('');

    if (!selectedBarbeiro || !selectedServico || !dataSelecionada || !selectedHorario) {
      setError('Selecione barbeiro, serviço, data e horário para confirmar.');
      return;
    }

    setEnviando(true);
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
        throw new Error(data.error || 'Erro ao realizar o agendamento.');
      }

      setConfirmacao({
        servico: selectedServico.nome,
        barbeiro: selectedBarbeiro.nome,
        data: formatarData(dataSelecionada),
        horario: selectedHorario,
        preco: selectedServico.preco,
        remarcado: isEditing,
      });

      limparFormulario();
      carregarHistorico();
    } catch (err: any) {
      setError(err.message || 'Erro ao processar o agendamento.');
    } finally {
      setEnviando(false);
    }
  };

  const iniciarEdicao = (ag: Agendamento) => {
    setConfirmacao(null);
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
    if (!window.confirm('Tem certeza de que deseja cancelar este agendamento?')) {
      return;
    }
    setError('');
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
        setError(data.error || 'Erro ao cancelar o agendamento.');
        return;
      }

      if (editingAgendamento?.id === id) {
        limparFormulario();
      }
      carregarHistorico();
    } catch {
      setError('Erro de conexão ao cancelar o agendamento.');
    }
  };

  const hojeStr = hojeLocal();
  const ativos = meusAgendamentos.filter((a) => ['CONFIRMADO', 'PENDENTE'].includes(a.status) && a.data >= hojeStr);

  const ehPassado = (ag: Agendamento) =>
    ag.data < hojeStr || ['CONCLUIDO', 'CANCELADO', 'FALTOU'].includes(ag.status);

  return (
    <div className="space-y-6">

      {/* Abas */}
      <div className="flex border-b border-[#222222] text-[10px] sm:text-xs gap-1">
        <button
          onClick={() => setActiveTab('agendar')}
          className={`py-3 px-5 font-black uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
            activeTab === 'agendar'
              ? 'border-orange-500 text-orange-500'
              : 'border-transparent text-neutral-500 hover:text-white'
          }`}
        >
          {editingAgendamento ? 'Remarcar horário' : 'Novo agendamento'}
        </button>
        <button
          onClick={() => {
            setActiveTab('historico');
            carregarHistorico();
          }}
          className={`py-3 px-5 font-black uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
            activeTab === 'historico'
              ? 'border-orange-500 text-orange-500'
              : 'border-transparent text-neutral-500 hover:text-white'
          }`}
        >
          Meus agendamentos ({ativos.length} ativos)
        </button>
      </div>

      {/* Aviso de remarcação em andamento */}
      {editingAgendamento && activeTab === 'agendar' && (
        <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-bold text-white">Você está remarcando um horário.</p>
            <p className="text-neutral-400">
              Horário original:{' '}
              <span className="text-orange-400 font-bold">
                {formatarData(editingAgendamento.data)} às {editingAgendamento.horario}
              </span>{' '}
              com {editingAgendamento.barbeiro?.usuario?.nome || 'barbeiro'}.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={limparFormulario}>
            Manter horário original
          </Button>
        </div>
      )}

      {/* Confirmação do agendamento realizado */}
      {confirmacao && (
        <div className="p-5 bg-emerald-950/20 border border-emerald-500/30 rounded-2xl flex items-start gap-4 text-xs relative">
          <button
            onClick={() => setConfirmacao(null)}
            className="absolute top-3 right-3 p-1 text-neutral-500 hover:text-white transition cursor-pointer"
            aria-label="Fechar confirmação"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-emerald-400 shrink-0">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="space-y-1.5 pr-6">
            <p className="font-black text-emerald-400 uppercase tracking-wider text-[10px]">
              {confirmacao.remarcado ? 'Horário remarcado' : 'Agendamento confirmado'}
            </p>
            <p className="text-white font-bold text-sm">
              {confirmacao.servico} · {confirmacao.data} às {confirmacao.horario}
            </p>
            <p className="text-neutral-400 leading-relaxed">
              Com <b className="text-neutral-200">{confirmacao.barbeiro}</b> ·{' '}
              <span className="text-orange-400 font-bold">{formatarPreco(confirmacao.preco)}</span> no local.
              Se precisar, você pode remarcar ou cancelar na aba <b>Meus agendamentos</b>.
            </p>
          </div>
        </div>
      )}

      {/* Aba: novo agendamento */}
      {activeTab === 'agendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Wizard */}
          <Card className="lg:col-span-2 space-y-6">
            {error && <Alert tipo="erro" onClose={() => setError('')}>{error}</Alert>}

            {/* Passo 1: barbeiro */}
            <div className="space-y-4 text-xs">
              <PassoTitulo numero={1}>Escolha o barbeiro</PassoTitulo>
              {loading ? (
                <Loading label="Buscando profissionais..." />
              ) : barbeiros.length === 0 ? (
                <EmptyState
                  icon={User}
                  title="Nenhum barbeiro disponível"
                  description="A equipe ainda não foi cadastrada. Tente novamente mais tarde."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {barbeiros.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSelectedBarbeiro(b);
                        setSelectedServico(null); // serviços variam por barbeiro
                      }}
                      className={`p-4 rounded-xl border cursor-pointer transition-colors flex items-center gap-4 text-left ${
                        selectedBarbeiro?.id === b.id
                          ? 'bg-[#1A1A1A] border-orange-500 shadow-lg shadow-orange-500/5'
                          : 'bg-[#1A1A1A]/50 border-[#222222] hover:border-orange-500/25'
                      }`}
                    >
                      <div className="h-10 w-10 bg-[#121212] border border-[#262626] rounded-full flex items-center justify-center text-orange-500 font-black text-sm shrink-0">
                        {b.nome[0].toUpperCase()}
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <h5 className="font-bold text-white truncate">{b.nome}</h5>
                        <p className="text-[10px] text-neutral-500 font-semibold">
                          {b.servicos.length > 0
                            ? `${b.servicos.length} serviço${b.servicos.length === 1 ? '' : 's'}`
                            : 'Sem serviços vinculados'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Passo 2: serviço */}
            {selectedBarbeiro && (
              <div className="space-y-4 text-xs border-t border-[#222222] pt-5">
                <PassoTitulo numero={2}>Escolha o serviço</PassoTitulo>
                {selectedBarbeiro.servicos.length === 0 ? (
                  <p className="text-neutral-500">
                    {selectedBarbeiro.nome} ainda não tem serviços vinculados. Escolha outro barbeiro.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedBarbeiro.servicos.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedServico(s)}
                        className={`p-4 rounded-xl border cursor-pointer transition-colors flex justify-between items-center gap-3 text-left ${
                          selectedServico?.id === s.id
                            ? 'bg-[#1A1A1A] border-orange-500 shadow-lg shadow-orange-500/5'
                            : 'bg-[#1A1A1A]/50 border-[#222222] hover:border-orange-500/25'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">{s.nome}</p>
                          <p className="text-[10px] text-neutral-500 font-semibold mt-1 flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {s.duracao} min
                          </p>
                        </div>
                        <span className="text-xs font-black text-orange-500 shrink-0">{formatarPreco(s.preco)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Passo 3: data e horário */}
            {selectedServico && selectedBarbeiro && (
              <div className="space-y-4 border-t border-[#222222] pt-5 text-xs">
                <PassoTitulo numero={3}>Escolha a data e o horário</PassoTitulo>

                <div className="flex items-center gap-2 bg-[#1A1A1A] px-3.5 py-2.5 rounded-xl border border-[#262626] text-xs w-full sm:w-64 focus-within:border-orange-500 transition-colors">
                  <Calendar className="h-4 w-4 text-orange-500 shrink-0" />
                  <input
                    type="date"
                    value={dataSelecionada}
                    min={hojeStr}
                    onChange={(e) => setDataSelecionada(e.target.value)}
                    className="bg-transparent focus:outline-none text-white w-full font-semibold cursor-pointer"
                    aria-label="Data do agendamento"
                  />
                </div>

                {dataSelecionada && (
                  <div className="space-y-3">
                    <h5 className="font-bold text-neutral-400 flex items-center gap-1.5 uppercase tracking-widest text-[9px]">
                      <Clock className="h-3.5 w-3.5 text-orange-500" /> Horários livres em {formatarData(dataSelecionada)}
                    </h5>

                    {carregandoSlots ? (
                      <Loading label="Consultando a agenda..." />
                    ) : slotsLivres.length === 0 ? (
                      <EmptyState
                        icon={Clock}
                        title="Sem horários livres nesta data"
                        description="Escolha outro dia — a grade respeita a escala e os compromissos do barbeiro."
                      />
                    ) : (
                      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                        {slotsLivres.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSelectedHorario(slot)}
                            className={`py-2.5 rounded-lg border font-display text-center font-bold text-xs transition-all cursor-pointer ${
                              selectedHorario === slot
                                ? 'bg-orange-500 border-orange-500 text-black shadow-lg shadow-orange-500/15 scale-[1.04]'
                                : 'bg-[#1A1A1A] border-[#242424] hover:border-orange-500/40 text-neutral-300 hover:text-white'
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

            {/* Passo 4: observações e confirmação */}
            {selectedHorario && (
              <div className="space-y-4 border-t border-[#222222] pt-5 text-xs">
                <PassoTitulo numero={4}>Alguma observação? (opcional)</PassoTitulo>
                <div className="flex gap-3 bg-[#1A1A1A] border border-[#262626] rounded-xl p-3.5 focus-within:border-orange-500 transition-colors">
                  <MessageSquare className="h-4 w-4 text-neutral-500 shrink-0 mt-0.5" />
                  <textarea
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    placeholder="Ex.: máquina 1 nas laterais, tesoura em cima..."
                    rows={2}
                    className="w-full bg-transparent focus:outline-none text-white resize-none text-xs placeholder:text-neutral-600 font-semibold"
                  />
                </div>

                <Button
                  icon={Check}
                  loading={enviando}
                  onClick={submeterAgendamento}
                  className="w-full py-3.5 tracking-widest"
                >
                  {editingAgendamento ? 'Confirmar remarcação' : 'Confirmar agendamento'}
                </Button>
              </div>
            )}
          </Card>

          {/* Resumo */}
          <Card className="h-fit space-y-4 text-xs lg:sticky lg:top-32">
            <CardHeader icon={Scissors} title="Resumo do atendimento" className="mb-0" />

            <div className="space-y-3 text-[11px]">
              {[
                { rotulo: 'Barbeiro', valor: selectedBarbeiro?.nome },
                { rotulo: 'Serviço', valor: selectedServico?.nome },
                { rotulo: 'Duração', valor: selectedServico ? `${selectedServico.duracao} min` : undefined },
                { rotulo: 'Data', valor: dataSelecionada ? formatarData(dataSelecionada) : undefined },
                { rotulo: 'Horário', valor: selectedHorario || undefined },
              ].map(({ rotulo, valor }) => (
                <div key={rotulo} className="flex justify-between items-baseline gap-3 border-b border-[#1E1E1E] pb-2.5">
                  <span className="text-neutral-500 font-bold uppercase tracking-wider text-[9px]">{rotulo}</span>
                  <span className={`font-bold text-right ${valor ? 'text-white' : 'text-neutral-600'}`}>
                    {valor || '—'}
                  </span>
                </div>
              ))}
              <div className="flex justify-between items-baseline pt-1">
                <span className="font-black text-white uppercase tracking-widest text-[10px]">Total</span>
                <span className="font-black text-orange-500 font-display text-lg">
                  {selectedServico ? formatarPreco(selectedServico.preco) : 'R$ 0,00'}
                </span>
              </div>
            </div>

            <p className="text-[10px] text-neutral-500 leading-relaxed border-t border-[#1E1E1E] pt-3.5">
              O pagamento é feito na barbearia. Você pode remarcar ou cancelar a qualquer momento
              pela aba Meus agendamentos.
            </p>
          </Card>
        </div>
      )}

      {/* Aba: meus agendamentos */}
      {activeTab === 'historico' && (
        <Card>
          <CardHeader
            icon={Clock}
            title="Meus agendamentos"
            action={
              <Button
                variant="ghost"
                size="sm"
                icon={RefreshCw}
                onClick={carregarHistorico}
                title="Recarregar"
                aria-label="Recarregar"
              />
            }
          />

          {error && <Alert tipo="erro" onClose={() => setError('')}>{error}</Alert>}

          {carregandoHistorico ? (
            <Loading label="Buscando seus agendamentos..." />
          ) : meusAgendamentos.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Você ainda não tem agendamentos"
              description="Marque seu primeiro horário na aba Novo agendamento."
              action={
                <Button variant="secondary" size="sm" icon={Calendar} onClick={() => setActiveTab('agendar')}>
                  Agendar agora
                </Button>
              }
            />
          ) : (
            (() => {
              const countFuturos = meusAgendamentos.filter((ag) => !ehPassado(ag)).length;
              const countPassados = meusAgendamentos.length - countFuturos;

              const agendamentosFiltrados = meusAgendamentos.filter((ag) => {
                if (filterHistorico === 'futuros') return !ehPassado(ag);
                if (filterHistorico === 'passados') return ehPassado(ag);
                return true;
              });

              const subTabs = [
                { id: 'todos' as const, label: `Todos (${meusAgendamentos.length})` },
                { id: 'futuros' as const, label: `Próximos (${countFuturos})` },
                { id: 'passados' as const, label: `Anteriores (${countPassados})` },
              ];

              return (
                <div className="space-y-4">
                  <div className="flex border-b border-[#222222] text-[10px] gap-1">
                    {subTabs.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setFilterHistorico(tab.id)}
                        className={`py-2 px-3.5 font-black uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                          filterHistorico === tab.id
                            ? 'border-orange-500 text-white'
                            : 'border-transparent text-neutral-500 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {agendamentosFiltrados.length === 0 ? (
                    <EmptyState
                      icon={Calendar}
                      title="Nada por aqui"
                      description="Nenhum agendamento neste período."
                    />
                  ) : (
                    <div className="space-y-3 text-xs">
                      {agendamentosFiltrados.map((ag) => {
                        const passado = ehPassado(ag);
                        const ativo = ['CONFIRMADO', 'PENDENTE'].includes(ag.status) && !passado;

                        return (
                          <div
                            key={ag.id}
                            className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                              ag.status === 'CANCELADO'
                                ? 'bg-[#1A1A1A]/20 border-[#222222] opacity-45'
                                : passado
                                ? 'bg-[#1A1A1A]/40 border-[#222222] opacity-75'
                                : 'bg-[#1A1A1A] border-[#242424] hover:border-orange-500/25'
                            }`}
                          >
                            <div className="flex items-start gap-4 min-w-0">
                              <div className="bg-[#121212] border border-[#262626] text-orange-500 font-display font-bold text-center px-4 py-2.5 rounded-xl shrink-0">
                                <span className="block text-base leading-none">{ag.horario}</span>
                                <span className="block text-[8px] text-neutral-500 uppercase tracking-widest mt-1.5">
                                  {formatarData(ag.data)}
                                </span>
                              </div>

                              <div className="space-y-1.5 min-w-0">
                                <h5 className="font-bold text-white text-sm">{ag.servico.nome}</h5>
                                <p className="text-[11px] text-neutral-400 font-semibold">
                                  com <b className="text-neutral-200">{ag.barbeiro.usuario.nome}</b>
                                </p>
                                <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px]">
                                  <span className="text-neutral-400 font-semibold">{ag.servico.duracao} min</span>
                                  <span className="text-neutral-600">·</span>
                                  <span className="text-orange-500 font-black">
                                    {formatarPreco(ag.precoPago || ag.servico.preco || 0)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0 self-end md:self-center">
                              <StatusBadge status={ag.status} />
                              {ativo && (
                                <div className="flex gap-2">
                                  <Button variant="secondary" size="sm" onClick={() => iniciarEdicao(ag)}>
                                    Remarcar
                                  </Button>
                                  <Button variant="danger" size="sm" onClick={() => cancelarMeuAgendamento(ag.id)}>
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
              );
            })()
          )}
        </Card>
      )}
    </div>
  );
}
