import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Archive, Check, Sparkles, RefreshCw } from 'lucide-react';
import { Servico } from '../types';

interface GerenciarServicosProps {
  token: string;
}

export default function GerenciarServicos({ token }: GerenciarServicosProps) {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Formulário de Cadastro/Edição
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [duracao, setDuracao] = useState(30);
  const [preco, setPreco] = useState(30);

  const carregarServicos = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/servicos');
      if (!res.ok) throw new Error('Falha ao carregar serviços.');
      const data = await res.json();
      setServicos(data);
    } catch (err: any) {
      setError(err.message || 'Erro de conexão.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarServicos();
  }, []);

  const resetarFormulario = () => {
    setNome('');
    setDuracao(30);
    setPreco(30);
    setIsEditing(false);
    setEditingId(null);
  };

  const lidarComSubmetimento = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!nome.trim() || duracao <= 0 || preco <= 0) {
      setError('Por favor, preencha todos os campos com valores válidos.');
      return;
    }

    try {
      const url = isEditing ? `/api/servicos/${editingId}` : '/api/servicos';
      const metodo = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method: metodo,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nome: nome.trim(),
          duracao: Number(duracao),
          preco: Number(preco),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao salvar serviço.');
      }

      setSuccess(isEditing ? 'Serviço atualizado com sucesso!' : 'Serviço cadastrado com sucesso!');
      resetarFormulario();
      carregarServicos();

      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.message || 'Falha ao processar operação.');
    }
  };

  const iniciarEdicao = (s: Servico) => {
    setIsEditing(true);
    setEditingId(s.id);
    setNome(s.nome);
    setDuracao(s.duracao);
    setPreco(s.preco);
  };

  const alternarStatus = async (id: string) => {
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/servicos/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erro ao alternar status do serviço.');
      }

      setSuccess(data.message || 'Status alterado com sucesso!');
      carregarServicos();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.message || 'Falha ao alterar status.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 selection:bg-orange-500 selection:text-black">
      {/* FORMULÁRIO DE CADASTRO / EDIÇÃO */}
      <div className="bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg h-fit">
        <h4 className="font-black text-white mb-4 flex items-center gap-2 text-xs uppercase tracking-widest">
          {isEditing ? <Edit2 className="h-4 w-4 text-orange-500" /> : <Plus className="h-4 w-4 text-orange-500" />}
          {isEditing ? 'Editar Serviço' : 'Cadastrar Serviço'}
        </h4>

        {/* FEEDBACK */}
        {error && (
          <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-red-400 text-xs mb-4 font-semibold">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 bg-orange-950/20 border border-orange-500/30 rounded-xl text-orange-400 text-xs mb-4 font-black uppercase tracking-wider">
            {success}
          </div>
        )}

        <form onSubmit={lidarComSubmetimento} className="space-y-4 text-xs">
          <div>
            <label className="block text-neutral-400 mb-1.5 font-bold uppercase tracking-wider text-[9px]">Nome do Serviço</label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Corte Degradê, Barboterapia..."
              className="w-full bg-[#1A1A1A] border border-[#262626] focus:border-orange-500 focus:outline-none rounded-xl p-3 text-white font-semibold placeholder:text-neutral-600 transition"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-400 mb-1.5 font-bold uppercase tracking-wider text-[9px]">Duração (Minutos)</label>
              <input
                type="number"
                value={duracao}
                onChange={(e) => setDuracao(Math.max(10, Number(e.target.value)))}
                min="10"
                step="5"
                className="w-full bg-[#1A1A1A] border border-[#262626] focus:border-orange-500 focus:outline-none rounded-xl p-3 text-white font-mono font-bold transition"
                required
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1.5 font-bold uppercase tracking-wider text-[9px]">Preço (R$)</label>
              <input
                type="number"
                value={preco}
                onChange={(e) => setPreco(Math.max(1, Number(e.target.value)))}
                min="1"
                className="w-full bg-[#1A1A1A] border border-[#262626] focus:border-orange-500 focus:outline-none rounded-xl p-3 text-white font-mono font-bold transition"
                required
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 py-3 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-black font-black uppercase tracking-widest rounded-xl shadow-lg shadow-orange-500/10 transition duration-200 cursor-pointer"
            >
              {isEditing ? 'Atualizar' : 'Salvar'}
            </button>
            {isEditing && (
              <button
                type="button"
                onClick={resetarFormulario}
                className="py-3 px-4 bg-[#1A1A1A] hover:bg-neutral-800 text-neutral-300 rounded-xl border border-[#262626] transition font-bold uppercase tracking-wider cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* LISTAGEM DOS SERVIÇOS DO SISTEMA */}
      <div className="lg:col-span-2 bg-[#121212] border border-[#222222] rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-[#222222]">
          <h4 className="font-black text-white flex items-center gap-2 text-xs uppercase tracking-widest">
            <Sparkles className="h-4 w-4 text-orange-500" />
            Serviços do Coletivo
          </h4>
          <button
            onClick={carregarServicos}
            className="p-2 bg-[#1A1A1A] hover:bg-[#222222] rounded-xl border border-[#262626] text-neutral-400 hover:text-orange-500 transition shadow-sm cursor-pointer"
            title="Recarregar"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12 text-neutral-500 text-xs font-semibold">
            <RefreshCw className="animate-spin h-5 w-5 mr-2 text-orange-500" /> Carregando lista de serviços...
          </div>
        ) : servicos.length === 0 ? (
          <div className="text-center py-12 text-neutral-500 text-xs italic">
            Nenhum serviço cadastrado no momento. Cadastre no formulário ao lado.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {servicos.map((s) => (
              <div
                key={s.id}
                className={`p-4 rounded-xl border transition flex flex-col justify-between gap-4 ${
                  s.ativo
                    ? 'bg-[#1A1A1A] border-[#222222] hover:border-orange-500/30 shadow-lg'
                    : 'bg-[#1A1A1A]/40 border-[#222222]/60 opacity-60'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start">
                    <h5 className="font-bold text-white text-xs">{s.nome}</h5>
                    <span
                      className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider border ${
                        s.ativo ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' : 'bg-neutral-800 text-neutral-500 border-neutral-750'
                      }`}
                    >
                      {s.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 mt-2.5 text-xs font-mono">
                    <span className="text-orange-500 font-black font-sans text-sm">R$ {s.preco.toFixed(2)}</span>
                    <span className="text-neutral-400 font-sans font-semibold">⏱ {s.duracao} min</span>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-[#222222] pt-3">
                  <button
                    onClick={() => iniciarEdicao(s)}
                    className="p-1.5 bg-[#121212] hover:bg-[#222222] border border-[#262626] text-neutral-300 hover:text-orange-500 rounded-lg shadow-sm transition text-[10px] flex items-center gap-1 font-bold uppercase tracking-wider cursor-pointer"
                    title="Editar"
                  >
                    <Edit2 className="h-3 w-3" /> Editar
                  </button>
                  <button
                    onClick={() => alternarStatus(s.id)}
                    className={`p-1.5 rounded-lg border shadow-sm transition text-[10px] flex items-center gap-1 font-bold uppercase tracking-wider cursor-pointer ${
                      s.ativo
                        ? 'bg-[#121212] hover:bg-[#222222] border-[#262626] text-neutral-400 hover:text-red-400'
                        : 'bg-[#121212] hover:bg-[#222222] border-[#262626] text-orange-500 hover:text-orange-600'
                    }`}
                    title={s.ativo ? 'Desativar' : 'Ativar'}
                  >
                    <Archive className="h-3 w-3" />
                    {s.ativo ? 'Desativar' : 'Ativar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
