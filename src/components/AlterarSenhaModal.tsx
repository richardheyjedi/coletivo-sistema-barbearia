import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Alert, Button, Field, Input, Modal } from './ui';

interface AlterarSenhaModalProps {
  token: string;
  onClose: () => void;
}

export default function AlterarSenhaModal({ token, onClose }: AlterarSenhaModalProps) {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const submeter = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (novaSenha.length < 6) {
      setError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (novaSenha !== confirmacao) {
      setError('A confirmação não confere com a nova senha.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/senha', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ senhaAtual, novaSenha }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Não foi possível alterar a senha.');
      }

      setSuccess(true);
      setTimeout(onClose, 1600);
    } catch (err: any) {
      setError(err.message || 'Falha de conexão com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="Alterar senha" onClose={onClose}>
      {success ? (
        <Alert tipo="sucesso">Senha alterada com sucesso!</Alert>
      ) : (
        <form onSubmit={submeter} className="space-y-4">
          {error && <Alert tipo="erro" onClose={() => setError('')}>{error}</Alert>}

          <Field label="Senha atual">
            <Input
              type="password"
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              autoComplete="current-password"
              required
            />
          </Field>

          <Field label="Nova senha" hint="Mínimo de 6 caracteres.">
            <Input
              type="password"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              autoComplete="new-password"
              required
            />
          </Field>

          <Field label="Confirmar nova senha">
            <Input
              type="password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              autoComplete="new-password"
              required
            />
          </Field>

          <div className="flex gap-2 pt-1">
            <Button type="submit" icon={KeyRound} loading={loading} className="flex-1">
              Salvar nova senha
            </Button>
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
