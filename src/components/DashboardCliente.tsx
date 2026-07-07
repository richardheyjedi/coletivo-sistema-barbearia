import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Scissors,
  X,
  RefreshCw,
  Award,
  ShieldCheck,
} from 'lucide-react';
import { Agendamento, Usuario } from '../types';
import { Alert, Button, Card, EmptyState, Loading, StatusBadge } from './ui';
import { formatarData, formatarPreco, hojeLocal } from '../lib/datas';

interface DashboardClienteProps {
  token: string;
  usuario: Usuario;
  onNavigateToSchedule?: () => void;
}

/** Nível de fidelidade baseado nos atendimentos concluídos. */
function getNivelFidelidade(count: number) {
  if (count >= 10)
    return { nivel: 'Lenda do Coletivo', desc: 'Respeito máximo na cadeira', cor: 'text-orange-400 border-orange-500/40 bg-orange-500/10' };
  if (count >= 5)
    return { nivel: 'Estilo de respeito', desc: 'Presença garantida no Coletivo', cor: 'text-sky-400 border-sky-500/40 bg-sky-500/10' };
  if (count >= 2)
    return { nivel: 'Cliente da casa', desc: 'Mantendo o visual em dia', cor: 'text-amber-400 border-amber-500/40 bg-amber-500/10' };
  return { nivel: 'Novo na área', desc: 'Primeiros cortes no Coletivo', cor: 'text-neutral-400 border-neutral-700 bg-neutral-800/30' };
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
      if (!res.ok) throw new Error('Falha ao carregar seus agendamentos.');
      setAgendamentos(await res.json());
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

    const originais = [...agendamentos];
    setAgendamentos((prev) =>
      prev.map((ag) => (ag.id === id ? { ...ag, status: 'CANCELADO' as const } : ag))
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

      setSuccess('Agendamento cancelado.');
    } catch (err: any) {
      setError(err.message || 'Erro ao cancelar o agendamento.');
      setAgendamentos(originais);
    } finally {
      setCancelingId(null);
    }
  };

  const hojeStr = hojeLocal();
  const ehPassado = (ag: Agendamento) =>
    ag.data < hojeStr || ['CONCLUIDO', 'CANCELADO', 'FALTOU'].includes(ag.status);

  const futuros = agendamentos.filter((ag) => !ehPassado(ag));
  const passados = agendamentos.filter(ehPassado);

  const concluidos = agendamentos.filter((ag) => ag.status === 'CONCLUIDO');
  const totalInvestido = concluidos.reduce((acc, ag) => acc + (ag.precoPago || ag.servico.preco || 0), 0);

  const proximoAgendamento = futuros
    .filter((ag) => ['CONFIRMADO', 'PENDENTE'].includes(ag.status))
    .sort((a, b) => `${a.data}T${a.horario}`.localeCompare(`${b.data}T${b.horario}`))[0];

  const fidelidade = getNivelFidelidade(concluidos.length);

  return (
    <div className="space-y-6">

      {/* Boas-vindas */}
      <div className="p-6 sm:p-8 bg-gradient-to-r from-[#111111] via-[#161616] to-[#0D0D0D] border border-[#222222] rounded-2xl relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none select-none">
          <Scissors className="h-44 w-44 rotate-45 text-orange-500" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2.5">
            <span className={`text-[9px] font-black tracking-widest uppercase border px-2.5 py-0.5 rounded-md inline-block ${fidelidade.cor}`}>
              {fidelidade.nivel}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white uppercase font-display tracking-wide">
              Salve, {usuario.nome.split(' ')[0]}!
            </h2>
            <p className="text-xs text-neutral-400 max-w-xl leading-relaxed">
              Acompanhe seus horários marcados, o histórico de cortes e mantenha o visual em dia.
            </p>
          </div>
          {onNavigateToSchedule && (
            <Button icon={Calendar} onClick={onNavigateToSchedule} className="shrink-0 tracking-widest">
              Agendar horário
            </Button>
          )}
        </div>
      </div>

      {success && <Alert tipo="sucesso" onClose={() => setSuccess('')}>{success}</Alert>}
      {error && <Alert tipo="erro" onClose={() => setError('')}>{error}</Alert>}

      {/* Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex items-center gap-4">
          <div className="p-3 bg-orange-500/10 border border-orange-500/20 text-orange-500 rounded-xl shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <span className="text-[9px] text-neutral-500 font-black uppercase tracking-widest">Próximo horário</span>
            <div className="text-xs font-bold text-white">
              {proximoAgendamento
                ? `${formatarData(proximoAgendamento.data)} às ${proximoAgendamento.horario}`
                : 'Nenhum agendado'}
            </div>
            {proximoAgendamento && (
              <p className="text-[10px] text-neutral-400 font-semibold truncate">
                {proximoAgendamento.servico.nome} com {proximoAgendamento.barbeiro.usuario.nome}
              </p>
            )}
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-3 bg-sky-500/10 border border-sky-500/20 text-sky-400 rounded-xl shrink-0">
            <Scissors className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-neutral-500 font-black uppercase tracking-widest">Cortes feitos</span>
            <div className="text-lg font-bold text-white font-display">{concluidos.length}</div>
            <p className="text-[10px] text-neutral-400 font-semibold">Serviços concluídos</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl shrink-0">
            <Award className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-neutral-500 font-black uppercase tracking-widest">Total investido</span>
            <div className="text-lg font-bold text-white font-display">{formatarPreco(totalInvestido)}</div>
            <p className="text-[10px] text-neutral-400 font-semibold">Em serviços concluídos</p>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="p-3 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-xl shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <span className="text-[9px] text-neutral-500 font-black uppercase tracking-widest">Fidelidade</span>
            <div className="text-xs font-bold text-white uppercase">{fidelidade.nivel}</div>
            <p className="text-[10px] text-neutral-400 font-semibold">{fidelidade.desc}</p>
          </div>
        </Card>
      </div>

      {/* Próximos + histórico */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Próximos horários */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex justify-between items-center border-b border-[#222222] pb-3">
            <h3 className="font-black text-white uppercase tracking-widest text-[11px] flex items-center gap-2">
              <Calendar className="h-4 w-4 text-orange-500" />
              Próximos horários ({futuros.length})
            </h3>
            {loading && <RefreshCw className="h-3.5 w-3.5 text-neutral-500 animate-spin" />}
          </div>

          {loading ? (
            <Loading label="Carregando seus horários..." />
          ) : futuros.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Nenhum horário marcado"
              description="Escolha o barbeiro, o serviço e o melhor horário — leva menos de um minuto."
              action={
                onNavigateToSchedule && (
                  <Button variant="secondary" size="sm" icon={Calendar} onClick={onNavigateToSchedule}>
                    Agendar agora
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-4">
              {futuros.map((ag) => {
                const podeCancelar = ['PENDENTE', 'CONFIRMADO'].includes(ag.status);
                return (
                  <div
                    key={ag.id}
                    className="bg-[#111111] border border-[#222222] hover:border-orange-500/25 rounded-2xl overflow-hidden shadow-md transition-colors flex flex-col sm:flex-row items-stretch"
                  >
                    {/* Canhoto de ticket */}
                    <div className="bg-[#141414] border-b sm:border-b-0 sm:border-r border-dashed border-[#2A2A2A] px-5 py-4 sm:py-6 flex sm:flex-col justify-between sm:justify-center items-center gap-2 shrink-0 text-center sm:w-32">
                      <div className="font-display text-orange-500 font-bold text-xl leading-none">
                        {ag.horario}
                      </div>
                      <div className="text-[9px] text-neutral-400 font-black uppercase tracking-widest bg-neutral-800/40 border border-neutral-700/50 px-2 py-0.5 rounded">
                        {formatarData(ag.data)}
                      </div>
                    </div>

                    {/* Conteúdo */}
                    <div className="p-5 flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-2 min-w-0">
                        <StatusBadge status={ag.status} />
                        <h4 className="font-bold text-white text-sm tracking-tight">
                          {ag.servico.nome}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-400 font-semibold">
                          <span>com <b className="text-neutral-200">{ag.barbeiro.usuario.nome}</b></span>
                          <span className="text-neutral-700">·</span>
                          <span className="text-orange-500 font-black">{formatarPreco(ag.servico.preco)}</span>
                          <span className="text-neutral-700">·</span>
                          <span>{ag.servico.duracao} min</span>
                        </div>
                        {ag.observacoes && (
                          <p className="text-[11px] text-neutral-500 bg-[#161616]/60 border border-[#222222] px-2.5 py-1.5 rounded-lg max-w-md leading-relaxed">
                            "{ag.observacoes}"
                          </p>
                        )}
                      </div>

                      {podeCancelar && (
                        <Button
                          variant="danger"
                          size="sm"
                          icon={X}
                          loading={cancelingId === ag.id}
                          onClick={() => cancelarAgendamento(ag.id)}
                          className="shrink-0 self-start sm:self-center"
                        >
                          Cancelar
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Histórico */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex justify-between items-center border-b border-[#222222] pb-3">
            <h3 className="font-black text-neutral-400 uppercase tracking-widest text-[11px] flex items-center gap-2">
              <Scissors className="h-4 w-4" />
              Histórico ({passados.length})
            </h3>
          </div>

          {loading ? (
            <Loading label="Carregando histórico..." />
          ) : passados.length === 0 ? (
            <EmptyState
              icon={Scissors}
              title="Sem histórico ainda"
              description="Seus cortes concluídos aparecerão aqui."
            />
          ) : (
            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {passados.map((ag) => {
                const isCancelado = ag.status === 'CANCELADO';
                return (
                  <div
                    key={ag.id}
                    className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-colors ${
                      isCancelado
                        ? 'bg-[#121212]/40 border-[#222222]/50 opacity-50'
                        : 'bg-[#121212] border-[#222222] hover:border-neutral-700'
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-[10px] text-neutral-400 font-semibold">
                        <span>{formatarData(ag.data)}</span>
                        <span className="text-neutral-600">·</span>
                        <span>{ag.horario}</span>
                        <StatusBadge status={ag.status} />
                      </div>
                      <h5 className={`font-bold text-white text-xs ${isCancelado ? 'line-through' : ''}`}>
                        {ag.servico.nome}
                      </h5>
                      <p className="text-[10px] text-neutral-500 font-semibold">
                        com {ag.barbeiro.usuario.nome}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-bold text-neutral-300 text-xs">
                        {formatarPreco(ag.precoPago || ag.servico.preco || 0)}
                      </div>
                      <span className="text-[9px] text-neutral-500 font-semibold">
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
