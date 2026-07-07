import React, { useState, useEffect } from 'react';
import { Plus, Check, RefreshCw, Calendar, Clock, Sparkles, Scissors, Ban, Trash2, X } from 'lucide-react';
import { Barbeiro, Servico, HorarioTrabalho, BloqueioHorario } from '../types';

interface GerenciarBarbeirosProps {
  token: string;
}

export default function GerenciarBarbeiros({ token }: GerenciarBarbeirosProps) {
  const [barbeiros, setBarbeiros] = useState<Barbeiro[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Seleção de Barbeiro Ativo para Configurações detalhadas
  const [selectedBarbeiro, setSelectedBarbeiro] = useState<Barbeiro | null>(null);
  const [subTab, setSubTab] = useState<'servicos' | 'horarios' | 'bloqueios'>('servicos');

  // FORM: Criar Barbeiro
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [telefone, setTelefone] = useState('');

  // CONFIGS: Serviços Vinculados
  const [servicosVinculadosIds, setServicosVinculadosIds] = useState<string[]>([]);

  // CONFIGS: Horários de Trabalho
  const [diaSemana, setDiaSemana] = useState(1); // Segunda-feira por padrão
  const [horaInicio, setHoraInicio] = useState('09:00');
  const [horaFim, setHoraFim] = useState('18:00');
  const [temAlmoco, setTemAlmoco] = useState(true);
  const [horaAlmocoInicio, setHoraAlmocoInicio] = useState('12:00');
  const [horaAlmocoFim, setHoraAlmocoFim] = useState('13:00');
  const [diaAtivo, setDiaAtivo] = useState(true);

  // CONFIGS: Bloqueios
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
      // Carregar barbeiros
      const resBarbeiros = await fetch('/api/barbeiros');
      if (!resBarbeiros.ok) throw new Error('Erro ao listar barbeiros.');
      const dataBarbeiros = await resBarbeiros.json();
      setBarbeiros(dataBarbeiros);

      // Carregar serviços ativos do sistema
      const resServicos = await fetch('/api/servicos');
      if (!resServicos.ok) throw new Error('Erro ao listar serviços.');
      const dataServicos = await resServicos.json();
      setServicos(dataServicos.filter((s: Servico) => s.ativo));

      // Atualizar barbeiro selecionado com os dados mais frescos se houver
      if (selectedBarbeiro) {
        const fresco = dataBarbeiros.find((b: Barbeiro) => b.id === selectedBarbeiro.id);
        if (fresco) {
          setSelectedBarbeiro(fresco);
          setServicosVinculadosIds(fresco.servicos.map((s: Servico) => s.id));
        }
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar dados.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDadosIniciais();
  }, []);

  // Monitorar seleção de barbeiro para sincronizar dados e carregar bloqueios
  useEffect(() => {
    if (selectedBarbeiro) {
      setServicosVinculadosIds(selectedBarbeiro.servicos.map((s) => s.id));
      carregarBloqueiosBarbeiro(selectedBarbeiro.id);
    } else {
      setBloqueios([]);
    }
  }, [selectedBarbeiro]);

  const carregarBloqueiosBarbeiro = async (barbeiroId: string) => {
    try {
      const res = await fetch(`/api/barbeiros/${barbeiroId}/bloqueios`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setBloqueios(data);
      }
    } catch (err) {
      console.error('Erro ao buscar bloqueios.');
    }
  };

  const lidarCriarBarbeiro = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!nome.trim() || !email.trim() || !senha.trim()) {
      setError('Nome, E-mail e Senha são obrigatórios.');
      return;
    }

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
        throw new Error(data.error || 'Erro ao criar barbeiro.');
      }

      setSuccess('Barbeiro cadastrado com sucesso!');
      setNome('');
      setEmail('');
      setSenha('');
      setTelefone('');
      carregarDadosIniciais();

      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.message || 'Erro ao processar requisição.');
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
      if (!res.ok) throw new Error(data.error || 'Erro ao vincular serviços.');

      setSuccess('Serviços vinculados com sucesso ao barbeiro!');
      carregarDadosIniciais();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const alternarSelecaoServico = (id: string) => {
    if (servicosVinculadosIds.includes(id)) {
      setServicosVinculadosIds(servicosVinculadosIds.filter((sid) => sid !== id));
    } else {
      setServicosVinculadosIds([...servicosVinculadosIds, id]);
    }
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
      if (!res.ok) throw new Error(data.error || 'Erro ao salvar horário.');

      setSuccess('Horário de trabalho atualizado com sucesso!');
      carregarDadosIniciais();
      setTimeout(() => setSuccess(''), 4000);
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
      setError('Por favor, selecione uma data para o bloqueio.');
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
          motivo: bloqueioMotivo.trim() || 'Bloqueio administrativo',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao adicionar bloqueio.');

      setSuccess('Horário bloqueado com sucesso!');
      setBloqueioData('');
      setBloqueioMotivo('');
      carregarBloqueiosBarbeiro(selectedBarbeiro.id);
      setTimeout(() => setSuccess(''), 4000);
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
      if (!res.ok) throw new Error(data.error || 'Erro ao deletar bloqueio.');

      setSuccess('Bloqueio removido com sucesso!');
      carregarBloqueiosBarbeiro(selectedBarbeiro.id);
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const getNomeDiaSemana = (dia: number) => {
    const dias = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    return dias[dia];
  };

  return (
    <div className="space-y-6 selection:bg-orange-500 selection:text-black">
      {/* SEÇÃO PRINCIPAL DE GERENCIAMENTO */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* FORM: CADASTRO DE BARBEIRO */}
        <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg h-fit space-y-4">
          <h4 className="font-black text-white flex items-center gap-2 text-xs uppercase tracking-widest">
            <Plus className="h-4 w-4 text-orange-500" />
            Adicionar Barbeiro
          </h4>

          {error && !selectedBarbeiro && (
            <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-red-400 text-xs font-semibold">
              {error}
            </div>
          )}
          {success && !selectedBarbeiro && (
            <div className="p-3 bg-orange-950/20 border border-orange-500/30 rounded-xl text-orange-400 text-xs font-black uppercase tracking-wider">
              {success}
            </div>
          )}

          <form onSubmit={lidarCriarBarbeiro} className="space-y-4 text-xs">
            <div>
              <label className="block text-neutral-400 mb-1.5 font-bold uppercase tracking-wider text-[9px]">Nome do Barbeiro</label>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Carlos Barber..."
                className="w-full bg-[#1A1A1A] border border-[#262626] focus:border-orange-500 focus:outline-none rounded-xl p-3 text-white font-semibold placeholder:text-neutral-600 transition"
                required
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1.5 font-bold uppercase tracking-wider text-[9px]">E-mail de Login</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Ex: carlos@barbearia.com"
                className="w-full bg-[#1A1A1A] border border-[#262626] focus:border-orange-500 focus:outline-none rounded-xl p-3 text-white font-semibold placeholder:text-neutral-600 font-mono transition"
                required
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1.5 font-bold uppercase tracking-wider text-[9px]">Senha Inicial</label>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full bg-[#1A1A1A] border border-[#262626] focus:border-orange-500 focus:outline-none rounded-xl p-3 text-white font-semibold placeholder:text-neutral-600 transition"
                required
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1.5 font-bold uppercase tracking-wider text-[9px]">Telefone/WhatsApp</label>
              <input
                type="text"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="Ex: (11) 99999-8888"
                className="w-full bg-[#1A1A1A] border border-[#262626] focus:border-orange-500 focus:outline-none rounded-xl p-3 text-white font-semibold placeholder:text-neutral-600 font-mono transition"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-black font-black uppercase tracking-widest rounded-xl shadow-lg shadow-orange-500/10 transition duration-200 cursor-pointer"
            >
              Criar Conta Barbeiro
            </button>
            <p className="text-[9px] text-neutral-500 text-center leading-relaxed font-bold uppercase tracking-wider">
              *Nota: Ao criar, o barbeiro recebe automaticamente uma escala de Segunda a Sábado.
            </p>
          </form>
        </div>

        {/* LISTA DE BARBEIROS DA EQUIPE */}
        <div className="lg:col-span-2 bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-[#222222]">
            <h4 className="font-black text-white flex items-center gap-2 text-xs uppercase tracking-widest">
              <Scissors className="h-4 w-4 text-orange-500" />
              Equipe de Barbeiros
            </h4>
            <button
              onClick={carregarDadosIniciais}
              className="p-2 bg-[#1A1A1A] hover:bg-[#222222] rounded-xl border border-[#262626] text-neutral-400 hover:text-orange-500 transition shadow-sm cursor-pointer"
              title="Recarregar"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          {loading && barbeiros.length === 0 ? (
            <div className="text-center py-12 text-neutral-500 text-xs font-semibold">Carregando barbeiros...</div>
          ) : barbeiros.length === 0 ? (
            <div className="text-center py-12 text-neutral-500 text-xs italic">Nenhum barbeiro cadastrado no momento.</div>
          ) : (
            <div className="space-y-3">
              {barbeiros.map((b) => (
                <div
                  key={b.id}
                  className={`p-4 rounded-xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    selectedBarbeiro?.id === b.id
                      ? 'bg-[#1A1A1A] border-orange-500/50 shadow-md shadow-orange-500/5'
                      : 'bg-[#1A1A1A] border-[#222222] hover:border-orange-500/20'
                  }`}
                >
                  <div className="space-y-1.5">
                    <h5 className="font-bold text-white text-xs flex items-center gap-2">
                      <span className="h-2.5 w-2.5 bg-orange-500 rounded-full"></span>
                      {b.nome}
                    </h5>
                    <p className="text-[10px] text-neutral-400 font-mono font-semibold">{b.email} | {b.telefone || 'Sem WhatsApp'}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {b.servicos.length === 0 ? (
                        <span className="text-[8px] text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 font-black uppercase tracking-wider">
                          Nenhum serviço vinculado
                        </span>
                      ) : (
                        b.servicos.map((s) => (
                          <span
                            key={s.id}
                            className="text-[8px] text-neutral-300 bg-[#121212] border border-[#2A2A2A] px-2 py-0.5 rounded font-black uppercase tracking-wider shadow-sm"
                          >
                            {s.nome}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedBarbeiro(b)}
                    className={`py-2.5 px-4 text-[10px] font-black uppercase tracking-wider rounded-xl border transition shrink-0 cursor-pointer ${
                      selectedBarbeiro?.id === b.id
                        ? 'bg-orange-500 border-orange-500 text-black shadow-lg shadow-orange-500/10'
                        : 'bg-[#121212] border-[#262626] hover:bg-[#1A1A1A] text-neutral-300 hover:text-white shadow-sm'
                    }`}
                  >
                    Escala & Perfil
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* PAINEL DE CONFIGURAÇÕES DO BARBEIRO SELECIONADO */}
      {selectedBarbeiro && (
        <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg space-y-5">
          <div className="flex justify-between items-center border-b border-[#222222] pb-4">
            <div>
              <span className="text-[8px] text-orange-400 font-black uppercase tracking-widest bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded">Perfil Ativo</span>
              <h4 className="font-black text-white text-sm mt-2">CONFIGURAÇÃO — {selectedBarbeiro.nome}</h4>
            </div>
            <button onClick={() => setSelectedBarbeiro(null)} className="p-2 bg-[#1A1A1A] border border-[#262626] rounded-xl text-neutral-400 hover:text-white transition cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* ABAS INTERNAS */}
          <div className="flex border-b border-[#222222] text-[10px] gap-2">
            <button
              onClick={() => setSubTab('servicos')}
              className={`py-3 px-4 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
                subTab === 'servicos'
                  ? 'border-orange-500 text-orange-500'
                  : 'border-transparent text-neutral-500 hover:text-white'
              }`}
            >
              Serviços Executados
            </button>
            <button
              onClick={() => setSubTab('horarios')}
              className={`py-3 px-4 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
                subTab === 'horarios'
                  ? 'border-orange-500 text-orange-500'
                  : 'border-transparent text-neutral-500 hover:text-white'
              }`}
            >
              Horário Semanal
            </button>
            <button
              onClick={() => setSubTab('bloqueios')}
              className={`py-3 px-4 font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
                subTab === 'bloqueios'
                  ? 'border-orange-500 text-orange-500'
                  : 'border-transparent text-neutral-500 hover:text-white'
              }`}
            >
              Folgas & Férias (Bloqueios)
            </button>
          </div>

          {/* NOTIFICAÇÃO FEEDBACKS */}
          {error && selectedBarbeiro && (
            <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-red-400 text-xs font-semibold">
              {error}
            </div>
          )}
          {success && selectedBarbeiro && (
            <div className="p-3 bg-orange-950/20 border border-orange-500/30 rounded-xl text-orange-400 text-xs font-black uppercase tracking-wider">
              {success}
            </div>
          )}

          {/* CONTEÚDO DAS ABAS */}
          <div className="text-xs">
            
            {/* ABA 1: SERVIÇOS VINCULADOS */}
            {subTab === 'servicos' && (
              <div className="space-y-4">
                <p className="text-neutral-400 font-bold uppercase tracking-wider text-[10px]">Selecione os serviços que <b>{selectedBarbeiro.nome}</b> está apto a realizar:</p>
                {servicos.length === 0 ? (
                  <p className="text-neutral-500 italic">Cadastre primeiro os serviços no painel de serviços.</p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {servicos.map((s) => {
                      const vinculado = servicosVinculadosIds.includes(s.id);
                      return (
                        <div
                          key={s.id}
                          onClick={() => alternarSelecaoServico(s.id)}
                          className={`p-3.5 rounded-xl border cursor-pointer transition flex justify-between items-center ${
                            vinculado
                              ? 'bg-orange-500/10 border-orange-500 text-orange-400 font-bold shadow-lg shadow-orange-500/5'
                              : 'bg-[#1A1A1A] border-[#222222] text-neutral-400 hover:border-orange-500/30'
                          }`}
                        >
                          <div>
                            <p className="font-bold text-white">{s.nome}</p>
                            <p className="text-[9px] text-neutral-500 font-mono font-semibold">⏱ {s.duracao}min | R$ {s.preco.toFixed(2)}</p>
                          </div>
                          {vinculado && <Check className="h-4 w-4 text-orange-500" />}
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="pt-4 border-t border-[#222222]">
                  <button
                    onClick={salvarServicosVinculados}
                    className="py-3 px-5 bg-orange-500 hover:bg-orange-600 text-black font-black uppercase tracking-widest rounded-xl transition cursor-pointer shadow-lg shadow-orange-500/10"
                  >
                    Salvar Vínculos de Serviço
                  </button>
                </div>
              </div>
            )}

            {/* ABA 2: HORÁRIO DE TRABALHO */}
            {subTab === 'horarios' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Form Horário */}
                <form onSubmit={salvarHorario} className="bg-[#1A1A1A] border border-[#222222] p-5 rounded-xl space-y-4">
                  <h5 className="font-black text-white flex items-center gap-1.5 uppercase tracking-wider">
                    <Clock className="h-4 w-4 text-orange-500" /> Configurar Dia
                  </h5>

                  <div>
                    <label className="block text-neutral-400 mb-1.5 font-bold uppercase tracking-wider text-[9px]">Dia da Semana</label>
                    <select
                      value={diaSemana}
                      onChange={(e) => setDiaSemana(Number(e.target.value))}
                      className="w-full bg-[#121212] border border-[#262626] p-2.5 rounded-xl focus:outline-none focus:border-orange-500 text-white font-bold cursor-pointer"
                    >
                      <option value="1">Segunda-feira</option>
                      <option value="2">Terça-feira</option>
                      <option value="3">Quarta-feira</option>
                      <option value="4">Quinta-feira</option>
                      <option value="5">Sexta-feira</option>
                      <option value="6">Sábado</option>
                      <option value="0">Domingo</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 py-1">
                    <input
                      type="checkbox"
                      id="diaAtivo"
                      checked={diaAtivo}
                      onChange={(e) => setDiaAtivo(e.target.checked)}
                      className="accent-orange-500 h-4 w-4 cursor-pointer"
                    />
                    <label htmlFor="diaAtivo" className="text-neutral-300 font-bold cursor-pointer select-none uppercase tracking-wider text-[9px]">
                      Barbeiro trabalha neste dia
                    </label>
                  </div>

                  {diaAtivo && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-neutral-400 mb-1 font-bold uppercase tracking-wider text-[9px]">Entrada</label>
                          <input
                            type="text"
                            value={horaInicio}
                            onChange={(e) => setHoraInicio(e.target.value)}
                            placeholder="09:00"
                            className="w-full bg-[#121212] border border-[#262626] p-2 rounded-xl focus:outline-none focus:border-orange-500 text-white text-center font-mono font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-neutral-400 mb-1 font-bold uppercase tracking-wider text-[9px]">Saída</label>
                          <input
                            type="text"
                            value={horaFim}
                            onChange={(e) => setHoraFim(e.target.value)}
                            placeholder="18:00"
                            className="w-full bg-[#121212] border border-[#262626] p-2 rounded-xl focus:outline-none focus:border-orange-500 text-white text-center font-mono font-bold"
                          />
                        </div>
                      </div>

                      <div className="space-y-2 pt-2.5 border-t border-[#262626]">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id="temAlmoco"
                            checked={temAlmoco}
                            onChange={(e) => setTemAlmoco(e.target.checked)}
                            className="accent-orange-500 h-4 w-4 cursor-pointer"
                          />
                          <label htmlFor="temAlmoco" className="text-neutral-300 font-bold cursor-pointer select-none uppercase tracking-wider text-[9px]">
                            Configurar Almoço
                          </label>
                        </div>

                        {temAlmoco && (
                          <div className="grid grid-cols-2 gap-2 pl-2">
                            <div>
                              <label className="block text-neutral-500 mb-1 font-bold uppercase tracking-wider text-[8px]">Início Almoço</label>
                              <input
                                type="text"
                                value={horaAlmocoInicio}
                                onChange={(e) => setHoraAlmocoInicio(e.target.value)}
                                placeholder="12:00"
                                className="w-full bg-[#121212] border border-[#262626] p-2 rounded-xl focus:outline-none focus:border-orange-500 text-white text-center font-mono font-bold"
                              />
                            </div>
                            <div>
                              <label className="block text-neutral-500 mb-1 font-bold uppercase tracking-wider text-[8px]">Fim Almoço</label>
                              <input
                                type="text"
                                value={horaAlmocoFim}
                                onChange={(e) => setHoraAlmocoFim(e.target.value)}
                                placeholder="13:00"
                                className="w-full bg-[#121212] border border-[#262626] p-2 rounded-xl focus:outline-none focus:border-orange-500 text-white text-center font-mono font-bold"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-black font-black uppercase tracking-wider rounded-xl cursor-pointer shadow-md"
                  >
                    Salvar Horário
                  </button>
                </form>

                {/* Tabela de horários atuais */}
                <div className="md:col-span-2 space-y-3">
                  <h5 className="font-black text-white text-[10px] uppercase tracking-widest">Escala de Trabalho Ativa de {selectedBarbeiro.nome}</h5>
                  {selectedBarbeiro.horariosTrabalho.length === 0 ? (
                    <p className="text-neutral-500 italic">Nenhum horário de trabalho configurado.</p>
                  ) : (
                    <div className="bg-[#1A1A1A] rounded-xl border border-[#222222] overflow-hidden shadow-lg">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#121212] text-neutral-400 font-black uppercase tracking-widest text-[9px] border-b border-[#222222]">
                            <th className="py-3 px-3">Dia</th>
                            <th className="py-3 px-3">Expediente</th>
                            <th className="py-3 px-3">Almoço</th>
                            <th className="py-3 px-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#222222] text-neutral-300">
                          {selectedBarbeiro.horariosTrabalho
                            .sort((a, b) => a.diaSemana - b.diaSemana)
                            .map((h) => (
                              <tr key={h.id} className="hover:bg-[#121212]/50 transition">
                                <td className="py-3 px-3 font-bold text-white">
                                  {getNomeDiaSemana(h.diaSemana)}
                                </td>
                                <td className="py-3 px-3 font-mono text-neutral-300 font-semibold">
                                  {h.ativo ? `${h.horaInicio} às ${h.horaFim}` : '--:--'}
                                </td>
                                <td className="py-3 px-3 font-mono text-neutral-400">
                                  {h.ativo && h.horaAlmocoInicio && h.horaAlmocoFim
                                    ? `${h.horaAlmocoInicio} às ${h.horaAlmocoFim}`
                                    : 'Sem intervalo'}
                                </td>
                                <td className="py-3 px-3">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider border ${
                                      h.ativo ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                                    }`}
                                  >
                                    {h.ativo ? 'Trabalha' : 'Folga'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ABA 3: BLOQUEIOS DE HORÁRIO */}
            {subTab === 'bloqueios' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Form Bloqueio */}
                <form onSubmit={salvarBloqueio} className="bg-[#1A1A1A] border border-[#222222] p-5 rounded-xl space-y-4">
                  <h5 className="font-black text-white flex items-center gap-1.5 uppercase tracking-wider">
                    <Ban className="h-4 w-4 text-orange-500" /> Adicionar Bloqueio
                  </h5>

                  <div>
                    <label className="block text-neutral-400 mb-1.5 font-bold uppercase tracking-wider text-[9px]">Data</label>
                    <input
                      type="date"
                      value={bloqueioData}
                      onChange={(e) => setBloqueioData(e.target.value)}
                      className="w-full bg-[#121212] border border-[#262626] p-2.5 rounded-xl focus:outline-none focus:border-orange-500 text-white font-mono font-bold cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center gap-2 py-1">
                    <input
                      type="checkbox"
                      id="bloqueioDiaTodo"
                      checked={bloqueioDiaTodo}
                      onChange={(e) => setBloqueioDiaTodo(e.target.checked)}
                      className="accent-orange-500 h-4 w-4 cursor-pointer"
                    />
                    <label htmlFor="bloqueioDiaTodo" className="text-neutral-300 font-bold cursor-pointer select-none uppercase tracking-wider text-[9px]">
                      Dia Inteiro (Folga/Feriado)
                    </label>
                  </div>

                  {!bloqueioDiaTodo && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-neutral-400 mb-1 font-bold uppercase tracking-wider text-[9px]">Início</label>
                        <input
                          type="text"
                          value={bloqueioHoraInicio}
                          onChange={(e) => setBloqueioHoraInicio(e.target.value)}
                          placeholder="14:00"
                          className="w-full bg-[#121212] border border-[#262626] p-2 rounded-xl focus:outline-none focus:border-orange-500 text-white text-center font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-400 mb-1 font-bold uppercase tracking-wider text-[9px]">Fim</label>
                        <input
                          type="text"
                          value={bloqueioHoraFim}
                          onChange={(e) => setBloqueioHoraFim(e.target.value)}
                          placeholder="16:00"
                          className="w-full bg-[#121212] border border-[#262626] p-2 rounded-xl focus:outline-none focus:border-orange-500 text-white text-center font-mono font-bold"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-neutral-400 mb-1.5 font-bold uppercase tracking-wider text-[9px]">Motivo/Observação</label>
                    <input
                      type="text"
                      value={bloqueioMotivo}
                      onChange={(e) => setBloqueioMotivo(e.target.value)}
                      placeholder="Ex: Médico, Reunião de equipe..."
                      className="w-full bg-[#121212] border border-[#262626] p-2.5 rounded-xl focus:outline-none focus:border-orange-500 text-white font-semibold placeholder:text-neutral-600 transition"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-black font-black uppercase tracking-wider rounded-xl cursor-pointer"
                  >
                    Confirmar Bloqueio
                  </button>
                </form>

                {/* Lista de bloqueios do barbeiro */}
                <div className="md:col-span-2 space-y-3">
                  <h5 className="font-black text-white text-[10px] uppercase tracking-widest flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-orange-500" />
                    Bloqueios de Agenda Atuais
                  </h5>
                  {bloqueios.length === 0 ? (
                    <p className="text-neutral-500 italic">Nenhum bloqueio de horário registrado.</p>
                  ) : (
                    <div className="space-y-2">
                      {bloqueios.map((b) => {
                        const dataFormatada = b.data.split('-').reverse().join('/');
                        return (
                          <div
                            key={b.id}
                            className="p-3.5 bg-[#1A1A1A] border border-[#222222] rounded-xl flex justify-between items-center hover:border-orange-500/20 transition shadow-lg"
                          >
                            <div className="space-y-0.5">
                              <p className="font-black text-white text-xs font-mono">
                                {dataFormatada} - {b.oDiaTodo ? 'O dia todo' : `Das ${b.horaInicio} às ${b.horaFim}`}
                              </p>
                              <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Motivo: {b.motivo}</p>
                            </div>
                            <button
                              onClick={() => deletarBloqueio(b.id)}
                              className="p-2 text-neutral-400 hover:text-red-400 hover:bg-[#222222] rounded-xl transition cursor-pointer border border-transparent hover:border-[#2A2A2A]"
                              title="Remover Bloqueio"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}
