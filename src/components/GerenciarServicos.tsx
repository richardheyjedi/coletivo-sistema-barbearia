import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Archive, Scissors, RefreshCw, Clock } from 'lucide-react';
import { Servico } from '../types';
import { Alert, Badge, Button, Card, CardHeader, EmptyState, Field, Input, Loading } from './ui';
import { formatarPreco } from '../lib/datas';

interface GerenciarServicosProps {
  token: string;
}

export default function GerenciarServicos({ token }: GerenciarServicosProps) {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Formulário de cadastro/edição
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
      if (!res.ok) throw new Error('Falha ao carregar os serviços.');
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
      setError('Preencha nome, duração e preço com valores válidos.');
      return;
    }

    setSalvando(true);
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
        throw new Error(data.error || 'Erro ao salvar o serviço.');
      }

      setSuccess(isEditing ? 'Serviço atualizado.' : 'Serviço cadastrado.');
      resetarFormulario();
      carregarServicos();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.message || 'Falha ao salvar o serviço.');
    } finally {
      setSalvando(false);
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
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao alterar o status do serviço.');
      }

      setSuccess(data.message || 'Status alterado.');
      carregarServicos();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err: any) {
      setError(err.message || 'Falha ao alterar o status.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

      {/* Formulário de cadastro/edição */}
      <Card className="h-fit">
        <CardHeader
          icon={isEditing ? Edit2 : Plus}
          title={isEditing ? 'Editar serviço' : 'Novo serviço'}
        />

        <div className="space-y-4">
          {error && <Alert tipo="erro" onClose={() => setError('')}>{error}</Alert>}
          {success && <Alert tipo="sucesso" onClose={() => setSuccess('')}>{success}</Alert>}

          <form onSubmit={lidarComSubmetimento} className="space-y-4 text-xs">
            <Field label="Nome do serviço">
              <Input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Corte degradê"
                required
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Duração (min)">
                <Input
                  type="number"
                  value={duracao}
                  onChange={(e) => setDuracao(Math.max(10, Number(e.target.value)))}
                  min={10}
                  step={5}
                  required
                />
              </Field>
              <Field label="Preço (R$)">
                <Input
                  type="number"
                  value={preco}
                  onChange={(e) => setPreco(Math.max(1, Number(e.target.value)))}
                  min={1}
                  step="0.5"
                  required
                />
              </Field>
            </div>

            <div className="flex gap-2 pt-1">
              <Button type="submit" loading={salvando} className="flex-1">
                {isEditing ? 'Atualizar serviço' : 'Salvar serviço'}
              </Button>
              {isEditing && (
                <Button type="button" variant="secondary" onClick={resetarFormulario}>
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        </div>
      </Card>

      {/* Lista de serviços */}
      <Card className="lg:col-span-2">
        <CardHeader
          icon={Scissors}
          title="Serviços do Coletivo"
          action={
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              onClick={carregarServicos}
              title="Recarregar lista"
              aria-label="Recarregar lista"
            />
          }
        />

        {loading ? (
          <Loading label="Carregando serviços..." />
        ) : servicos.length === 0 ? (
          <EmptyState
            icon={Scissors}
            title="Nenhum serviço cadastrado"
            description="Cadastre o primeiro serviço no formulário ao lado — ele ficará disponível para vincular aos barbeiros e para o agendamento online."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {servicos.map((s) => (
              <div
                key={s.id}
                className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
                  s.ativo
                    ? 'bg-[#1A1A1A] border-[#242424] hover:border-orange-500/30'
                    : 'bg-[#1A1A1A]/40 border-[#222222]/60 opacity-60'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <h5 className="font-bold text-white text-xs leading-snug">{s.nome}</h5>
                    <Badge tone={s.ativo ? 'orange' : 'neutral'}>
                      {s.ativo ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-xs">
                    <span className="text-orange-500 font-black text-sm font-display">
                      {formatarPreco(s.preco)}
                    </span>
                    <span className="text-neutral-400 font-semibold flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {s.duracao} min
                    </span>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t border-[#242424] pt-3">
                  <Button variant="secondary" size="sm" icon={Edit2} onClick={() => iniciarEdicao(s)}>
                    Editar
                  </Button>
                  <Button
                    variant={s.ativo ? 'danger' : 'secondary'}
                    size="sm"
                    icon={Archive}
                    onClick={() => alternarStatus(s.id)}
                  >
                    {s.ativo ? 'Desativar' : 'Reativar'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
