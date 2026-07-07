import React, { useState, useEffect } from 'react';
import {
  Plus,
  Check,
  RefreshCw,
  Calendar,
  Clock,
  Scissors,
  Ban,
  Trash2,
  X,
  Users,
} from 'lucide-react';
import { Barbeiro, Servico, BloqueioHorario } from '../types';
import { Alert, Badge, Button, Card, CardHeader, EmptyState, Field, Input, Loading } from './ui';
import { formatarData, formatarPreco } from '../lib/datas';

interface GerenciarBarbeirosProps {
  token: string;
}

const NOMES_DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

const inputHoraClass =
  'w-full bg-[#121212] border border-[#262626] p-2 rounded-xl focus:outline-none focus:border-orange-500 text-white text-center font-semibold cursor-pointer';

export default function GerenciarBarbeiros({ token }: GerenciarBarbeirosProps) {
  const [barbeiros, setBarbeiros] = useState<Barbeiro[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Barbeiro selecionado para configuração
  const [selectedBarbeiro, setSelectedBarbeiro] = useState<Barbeiro | null>(null);
  const [subTab, setSubTab] = useState<'servicos' | 'horarios' | 'bloqueios'>('servicos');

  // Form: criar barbeiro
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [telefone, setTelefone] = useState('');
  const [criando, setCriando] = useState(false);

  // Config: serviços vinculados
  const [servicosVinculadosIds, setServicosVinculadosIds] = useState<string[]>([]);

  // Config: horários de trabalho
  const [diaSemana, setDiaSemana] = useState(1);
  const [horaInicio, setHoraInicio] = useState('09:00');
  const [horaFim, setHoraFim] = useState('18:00');
  const [temAlmoco, setTemAlmoco] = useState(true);
  const [horaAlmocoInicio, setHoraAlmocoInicio] = useState('12:00');
  const [horaAlmocoFim, setHoraAlmocoFim] = useState('13:00');
  const [diaAtivo, setDiaAtivo] = useState(true);

  // Config: bloqueios
  const [bloqueios, setBloqueios] = useState<BloqueioHorario[]>([]);
  const [bloqueioData, setBloqueioData] = useState('');
  const [bloqueioDiaTodo, setBloqueioDiaTodo] = useState(true);
  const [bloqueioHoraInicio, setBloqueioHoraInicio] = useState('14:00');
  const [bloqueioHoraFim, setBloqueioHoraFim] = useState('16:00');
  const [bloqueioMotivo, setBloqueioMotivo] = useState('');

  const carregarDadosIniciais = async () => {
    setLoading(true);
    setError('');
    try {
      const resBarbeiros = await fetch('/api/barbeiros');
      if (!resBarbeiros.ok) throw new Error('Erro ao listar os barbeiros.');
      const dataBarbeiros = await resBarbeiros.json();
      setBarbeiros(dataBarbeiros);

      const resServicos = await fetch('/api/servicos');
      if (!resServicos.ok) throw new Error('Erro ao listar os serviços.');
      const dataServicos = await resServicos.json();
      setServicos(dataServicos.filter((s: Servico) => s.ativo));

      // Sincronizar o barbeiro selecionado com dados atualizados
      if (selectedBarbeiro) {
        const fresco = dataBarbeiros.find((b: Barbeiro) => b.id === selectedBarbeiro.id);
        if (fresco) {
          setSelectedBarbeiro(fresco);
          setServicosVinculadosIds(fresco.servicos.map((s: Servico) => s.id));
        }
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar os dados.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDadosIniciais();
  }, []);

  useEffect(() => {
    if (selectedBarbeiro) {
      setServicosVinculadosIds(selectedBarbeiro.servicos.map((s) => s.id));
      carregarBloqueiosBarbeiro(selectedBarbeiro.id);
    } else {
      setBloqueios([]);
    }
  }, [selectedBarbeiro?.id]);

  const carregarBloqueiosBarbeiro = async (barbeiroId: string) => {
    try {
      const res = await fetch(`/api/barbeiros/${barbeiroId}/bloqueios`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setBloqueios(await res.json());
      }
    } catch {
      // recarregado na próxima interação
    }
  };

  const exibirSucesso = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 4000);
  };

  const lidarCriarBarbeiro = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!nome.trim() || !email.trim() || !senha.trim()) {
      setError('Nome, e-mail e senha são obrigatórios.');
      return;
    }

    setCriando(true);
    try {
      const res = await fetch('/api/barbeiros', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nome: nome.trim(),
          email: email.trim(),
          senha,
          telefone: telefone.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao criar o barbeiro.');
      }

      exibirSucesso('Barbeiro cadastrado com escala padrão (Seg–Sáb).');
      setNome('');
      setEmail('');
      setSenha('');
      setTelefone('');
      carregarDadosIniciais();
    } catch (err: any) {
      setError(err.message || 'Erro ao criar o barbeiro.');
    } finally {
      setCriando(false);
    }
  };

  const salvarServicosVinculados = async () => {
    if (!selectedBarbeiro) return;
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/barbeiros/${selectedBarbeiro.id}/servicos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ servicoIds: servicosVinculadosIds }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao vincular os serviços.');

      exibirSucesso('Serviços do barbeiro atualizados.');
      carregarDadosIniciais();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const alternarSelecaoServico = (id: string) => {
    setServicosVinculadosIds((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]
    );
  };

  const salvarHorario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBarbeiro) return;
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/barbeiros/${selectedBarbeiro.id}/horarios`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          diaSemana: Number(diaSemana),
          horaInicio,
          horaFim,
          horaAlmocoInicio: temAlmoco ? horaAlmocoInicio : null,
          horaAlmocoFim: temAlmoco ? horaAlmocoFim : null,
          ativo: diaAtivo,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar o horário.');

      exibirSucesso(`Escala de ${NOMES_DIAS[diaSemana]} atualizada.`);
      carregarDadosIniciais();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const salvarBloqueio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBarbeiro) return;
    setError('');
    setSuccess('');

    if (!bloqueioData) {
      setError('Selecione a data do bloqueio.');
      return;
    }

    try {
      const res = await fetch(`/api/barbeiros/${selectedBarbeiro.id}/bloqueios`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          data: bloqueioData,
          oDiaTodo: bloqueioDiaTodo,
          horaInicio: bloqueioDiaTodo ? null : bloqueioHoraInicio,
          horaFim: bloqueioDiaTodo ? null : bloqueioHoraFim,
          motivo: bloqueioMotivo.trim() || 'Bloqueio de agenda',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao adicionar o bloqueio.');

      exibirSucesso('Bloqueio adicionado à agenda.');
      setBloqueioData('');
      setBloqueioMotivo('');
      carregarBloqueiosBarbeiro(selectedBarbeiro.id);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deletarBloqueio = async (bloqueioId: string) => {
    if (!selectedBarbeiro) return;
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/barbeiros/bloqueios/${bloqueioId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao remover o bloqueio.');

      exibirSucesso('Bloqueio removido.');
      carregarBloqueiosBarbeiro(selectedBarbeiro.id);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const subTabs = [
    { id: 'servicos' as const, label: 'Serviços executados' },
    { id: 'horarios' as const, label: 'Escala semanal' },
    { id: 'bloqueios' as const, label: 'Folgas & bloqueios' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Form: novo barbeiro */}
        <Card className="h-fit">
          <CardHeader icon={Plus} title="Novo barbeiro" />

          <div className="space-y-4">
            {error && !selectedBarbeiro && <Alert tipo="erro" onClose={() => setError('')}>{error}</Alert>}
            {success && !selectedBarbeiro && <Alert tipo="sucesso" onClose={() => setSuccess('')}>{success}</Alert>}

            <form onSubmit={lidarCriarBarbeiro} className="space-y-4 text-xs">
              <Field label="Nome">
                <Input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Nome do barbeiro"
                  required
                />
              </Field>
              <Field label="E-mail de acesso">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@exemplo.com"
                  required
                />
              </Field>
              <Field label="Senha inicial" hint="O barbeiro pode trocá-la depois no menu Alterar senha.">
                <Input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Mínimo de 6 caracteres"
                  autoComplete="new-password"
                  required
                />
              </Field>
              <Field label="Telefone/WhatsApp (opcional)">
                <Input
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(11) 99999-8888"
                />
              </Field>

              <Button type="submit" loading={criando} className="w-full">
                Criar conta do barbeiro
              </Button>
              <p className="text-[9px] text-neutral-500 text-center leading-relaxed font-semibold">
                Ao criar, o barbeiro já recebe a escala padrão: Seg–Sex 09:00–18:00
                (almoço 12:00–13:00) e Sáb 09:00–14:00.
              </p>
            </form>
          </div>
        </Card>

        {/* Lista da equipe */}
        <Card className="lg:col-span-2">
          <CardHeader
            icon={Users}
            title="Equipe de barbeiros"
            action={
              <Button
                variant="ghost"
                size="sm"
                icon={RefreshCw}
                onClick={carregarDadosIniciais}
                title="Recarregar"
                aria-label="Recarregar"
              />
            }
          />

          {loading && barbeiros.length === 0 ? (
            <Loading label="Carregando a equipe..." />
          ) : barbeiros.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Nenhum barbeiro cadastrado"
              description="Cadastre o primeiro barbeiro no formulário ao lado para liberar o agendamento online."
            />
          ) : (
            <div className="space-y-3">
              {barbeiros.map((b) => (
                <div
                  key={b.id}
                  className={`p-4 rounded-xl border transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    selectedBarbeiro?.id === b.id
                      ? 'bg-[#1A1A1A] border-orange-500/50'
                      : 'bg-[#1A1A1A] border-[#222222] hover:border-orange-500/25'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <h5 className="font-bold text-white text-xs flex items-center gap-2">
                      <span className="h-2 w-2 bg-orange-500 rounded-full shrink-0" />
                      {b.nome}
                    </h5>
                    <p className="text-[10px] text-neutral-400 font-semibold truncate">
                      {b.email}{b.telefone ? ` · ${b.telefone}` : ''}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {b.servicos.length === 0 ? (
                        <Badge tone="red">Nenhum serviço vinculado</Badge>
                      ) : (
                        b.servicos.map((s) => (
                          <Badge key={s.id} tone="neutral">{s.nome}</Badge>
                        ))
                      )}
                    </div>
                  </div>

                  <Button
                    variant={selectedBarbeiro?.id === b.id ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setSelectedBarbeiro(selectedBarbeiro?.id === b.id ? null : b)}
                    className="shrink-0"
                  >
                    {selectedBarbeiro?.id === b.id ? 'Fechar configuração' : 'Escala & perfil'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Configuração do barbeiro selecionado */}
      {selectedBarbeiro && (
        <Card>
          <div className="flex justify-between items-center border-b border-[#222222] pb-4 mb-4">
            <div className="space-y-1.5">
              <Badge tone="orange">Configurando</Badge>
              <h4 className="font-bold text-white text-sm font-display uppercase tracking-wide">
                {selectedBarbeiro.nome}
              </h4>
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon={X}
              onClick={() => setSelectedBarbeiro(null)}
              aria-label="Fechar configuração"
            />
          </div>

          {/* Sub-abas */}
          <div className="flex flex-wrap border-b border-[#222222] text-[10px] gap-1 mb-4">
            {subTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`py-2.5 px-4 font-black uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                  subTab === tab.id
                    ? 'border-orange-500 text-orange-500'
                    : 'border-transparent text-neutral-500 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {error && <Alert tipo="erro" onClose={() => setError('')}>{error}</Alert>}
            {success && <Alert tipo="sucesso" onClose={() => setSuccess('')}>{success}</Alert>}
          </div>

          <div className="text-xs mt-4">

            {/* Aba 1: serviços vinculados */}
            {subTab === 'servicos' && (
              <div className="space-y-4">
                <p className="text-neutral-400 font-semibold">
                  Selecione os serviços que <b className="text-white">{selectedBarbeiro.nome}</b> realiza:
                </p>
                {servicos.length === 0 ? (
                  <EmptyState
                    icon={Scissors}
                    title="Nenhum serviço ativo"
                    description="Cadastre os serviços na aba Serviços antes de vinculá-los ao barbeiro."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {servicos.map((s) => {
                      const vinculado = servicosVinculadosIds.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => alternarSelecaoServico(s.id)}
                          className={`p-3.5 rounded-xl border cursor-pointer transition-colors flex justify-between items-center gap-2 text-left ${
                            vinculado
                              ? 'bg-orange-500/10 border-orange-500 text-orange-400'
                              : 'bg-[#1A1A1A] border-[#222222] text-neutral-400 hover:border-orange-500/30'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate">{s.nome}</p>
                            <p className="text-[9px] text-neutral-500 font-semibold mt-0.5">
                              {s.duracao} min · {formatarPreco(s.preco)}
                            </p>
                          </div>
                          {vinculado && <Check className="h-4 w-4 text-orange-500 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="pt-4 border-t border-[#222222]">
                  <Button onClick={salvarServicosVinculados}>Salvar serviços do barbeiro</Button>
                </div>
              </div>
            )}

            {/* Aba 2: escala semanal */}
            {subTab === 'horarios' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                {/* Form de escala */}
                <form onSubmit={salvarHorario} className="bg-[#1A1A1A] border border-[#222222] p-5 rounded-xl space-y-4 h-fit">
                  <h5 className="font-black text-white flex items-center gap-1.5 uppercase tracking-widest text-[10px]">
                    <Clock className="h-4 w-4 text-orange-500" /> Configurar dia
                  </h5>

                  <Field label="Dia da semana">
                    <select
                      value={diaSemana}
                      onChange={(e) => setDiaSemana(Number(e.target.value))}
                      className="w-full bg-[#121212] border border-[#262626] p-2.5 rounded-xl focus:outline-none focus:border-orange-500 text-white font-semibold cursor-pointer"
                    >
                      {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                        <option key={d} value={d}>{NOMES_DIAS[d]}</option>
                      ))}
                    </select>
                  </Field>

                  <label className="flex items-center gap-2 py-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={diaAtivo}
                      onChange={(e) => setDiaAtivo(e.target.checked)}
                      className="accent-orange-500 h-4 w-4 cursor-pointer"
                    />
                    <span className="text-neutral-300 font-bold uppercase tracking-wider text-[9px]">
                      Trabalha neste dia
                    </span>
                  </label>

                  {diaAtivo && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <Field label="Entrada">
                          <input
                            type="time"
                            value={horaInicio}
                            onChange={(e) => setHoraInicio(e.target.value)}
                            className={inputHoraClass}
                            required
                          />
                        </Field>
                        <Field label="Saída">
                          <input
                            type="time"
                            value={horaFim}
                            onChange={(e) => setHoraFim(e.target.value)}
                            className={inputHoraClass}
                            required
                          />
                        </Field>
                      </div>

                      <div className="space-y-2.5 pt-2.5 border-t border-[#262626]">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={temAlmoco}
                            onChange={(e) => setTemAlmoco(e.target.checked)}
                            className="accent-orange-500 h-4 w-4 cursor-pointer"
                          />
                          <span className="text-neutral-300 font-bold uppercase tracking-wider text-[9px]">
                            Intervalo de almoço
                          </span>
                        </label>

                        {temAlmoco && (
                          <div className="grid grid-cols-2 gap-2">
                            <Field label="Início">
                              <input
                                type="time"
                                value={horaAlmocoInicio}
                                onChange={(e) => setHoraAlmocoInicio(e.target.value)}
                                className={inputHoraClass}
                              />
                            </Field>
                            <Field label="Fim">
                              <input
                                type="time"
                                value={horaAlmocoFim}
                                onChange={(e) => setHoraAlmocoFim(e.target.value)}
                                className={inputHoraClass}
                              />
                            </Field>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <Button type="submit" className="w-full">Salvar dia da escala</Button>
                </form>

                {/* Escala atual */}
                <div className="md:col-span-2 space-y-3">
                  <h5 className="font-black text-white text-[10px] uppercase tracking-widest">
                    Escala atual de {selectedBarbeiro.nome.split(' ')[0]}
                  </h5>
                  {selectedBarbeiro.horariosTrabalho.length === 0 ? (
                    <EmptyState
                      icon={Clock}
                      title="Escala não configurada"
                      description="Configure os dias de trabalho no formulário ao lado."
                    />
                  ) : (
                    <div className="bg-[#1A1A1A] rounded-xl border border-[#222222] overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#121212] text-neutral-500 font-black uppercase tracking-widest text-[9px] border-b border-[#222222]">
                              <th className="py-3 px-3.5">Dia</th>
                              <th className="py-3 px-3.5">Expediente</th>
                              <th className="py-3 px-3.5">Almoço</th>
                              <th className="py-3 px-3.5">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#222222] text-neutral-300">
                            {[...selectedBarbeiro.horariosTrabalho]
                              .sort((a, b) => a.diaSemana - b.diaSemana)
                              .map((h) => (
                                <tr key={h.id} className="hover:bg-[#121212]/50 transition-colors">
                                  <td className="py-3 px-3.5 font-bold text-white">{NOMES_DIAS[h.diaSemana]}</td>
                                  <td className="py-3 px-3.5 font-semibold">
                                    {h.ativo ? `${h.horaInicio} às ${h.horaFim}` : '—'}
                                  </td>
                                  <td className="py-3 px-3.5 text-neutral-400">
                                    {h.ativo && h.horaAlmocoInicio && h.horaAlmocoFim
                                      ? `${h.horaAlmocoInicio} às ${h.horaAlmocoFim}`
                                      : 'Sem intervalo'}
                                  </td>
                                  <td className="py-3 px-3.5">
                                    <Badge tone={h.ativo ? 'orange' : 'neutral'}>
                                      {h.ativo ? 'Trabalha' : 'Folga'}
                                    </Badge>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Aba 3: bloqueios */}
            {subTab === 'bloqueios' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                {/* Form de bloqueio */}
                <form onSubmit={salvarBloqueio} className="bg-[#1A1A1A] border border-[#222222] p-5 rounded-xl space-y-4 h-fit">
                  <h5 className="font-black text-white flex items-center gap-1.5 uppercase tracking-widest text-[10px]">
                    <Ban className="h-4 w-4 text-orange-500" /> Novo bloqueio
                  </h5>

                  <Field label="Data">
                    <input
                      type="date"
                      value={bloqueioData}
                      onChange={(e) => setBloqueioData(e.target.value)}
                      className="w-full bg-[#121212] border border-[#262626] p-2.5 rounded-xl focus:outline-none focus:border-orange-500 text-white font-semibold cursor-pointer"
                      required
                    />
                  </Field>

                  <label className="flex items-center gap-2 py-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={bloqueioDiaTodo}
                      onChange={(e) => setBloqueioDiaTodo(e.target.checked)}
                      className="accent-orange-500 h-4 w-4 cursor-pointer"
                    />
                    <span className="text-neutral-300 font-bold uppercase tracking-wider text-[9px]">
                      Dia inteiro (folga/feriado)
                    </span>
                  </label>

                  {!bloqueioDiaTodo && (
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Início">
                        <input
                          type="time"
                          value={bloqueioHoraInicio}
                          onChange={(e) => setBloqueioHoraInicio(e.target.value)}
                          className={inputHoraClass}
                        />
                      </Field>
                      <Field label="Fim">
                        <input
                          type="time"
                          value={bloqueioHoraFim}
                          onChange={(e) => setBloqueioHoraFim(e.target.value)}
                          className={inputHoraClass}
                        />
                      </Field>
                    </div>
                  )}

                  <Field label="Motivo (opcional)">
                    <input
                      type="text"
                      value={bloqueioMotivo}
                      onChange={(e) => setBloqueioMotivo(e.target.value)}
                      placeholder="Ex.: consulta médica"
                      className="w-full bg-[#121212] border border-[#262626] p-2.5 rounded-xl focus:outline-none focus:border-orange-500 text-white font-semibold placeholder:text-neutral-600"
                    />
                  </Field>

                  <Button type="submit" className="w-full">Adicionar bloqueio</Button>
                </form>

                {/* Lista de bloqueios */}
                <div className="md:col-span-2 space-y-3">
                  <h5 className="font-black text-white text-[10px] uppercase tracking-widest flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-orange-500" />
                    Bloqueios agendados
                  </h5>
                  {bloqueios.length === 0 ? (
                    <EmptyState
                      icon={Ban}
                      title="Nenhum bloqueio registrado"
                      description="Use os bloqueios para folgas, férias ou compromissos — os horários somem do agendamento online."
                    />
                  ) : (
                    <div className="space-y-2">
                      {bloqueios.map((b) => (
                        <div
                          key={b.id}
                          className="p-3.5 bg-[#1A1A1A] border border-[#222222] rounded-xl flex justify-between items-center gap-3 hover:border-orange-500/25 transition-colors"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <p className="font-bold text-white text-xs">
                              {formatarData(b.data)} · {b.oDiaTodo ? 'Dia inteiro' : `das ${b.horaInicio} às ${b.horaFim}`}
                            </p>
                            <p className="text-[10px] text-neutral-400 font-semibold truncate">{b.motivo}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={Trash2}
                            onClick={() => deletarBloqueio(b.id)}
                            title="Remover bloqueio"
                            aria-label="Remover bloqueio"
                            className="hover:text-red-400 shrink-0"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
