import React, { useState } from 'react';
import { Scissors, Mail, Lock, User, Phone } from 'lucide-react';
import { Usuario } from '../types';
import { Alert, Button } from './ui';

interface AuthLayoutProps {
  onLoginSuccess: (token: string, usuario: Usuario) => void;
}

const campoClass =
  'flex gap-2.5 bg-[#1A1A1A] border border-[#262626] rounded-xl p-3 items-center focus-within:border-orange-500 transition-colors';

export default function AuthLayout({ onLoginSuccess }: AuthLayoutProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Campos do formulário
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [telefone, setTelefone] = useState('');

  const lidarComSubmetimento = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLogin) {
      if (!email.trim() || !senha.trim()) {
        setError('Preencha e-mail e senha para entrar.');
        return;
      }
    } else {
      if (!nome.trim() || !email.trim() || !senha.trim()) {
        setError('Preencha nome, e-mail e senha para se cadastrar.');
        return;
      }
      if (senha.length < 6) {
        setError('A senha deve ter pelo menos 6 caracteres.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/registrar';
      const bodyPayload = isLogin
        ? { email: email.trim(), senha }
        : { nome: nome.trim(), email: email.trim(), senha, telefone: telefone.trim() || null };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Não foi possível processar a solicitação.');
      }

      onLoginSuccess(data.token, data.usuario);
    } catch (err: any) {
      setError(err.message || 'Falha de conexão com o servidor.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] p-4 font-sans">
      <div className="w-full max-w-md bg-[#121212] border border-[#222222] rounded-2xl shadow-2xl shadow-black/60 p-6 sm:p-8 space-y-6">

        {/* Marca */}
        <div className="text-center space-y-4">
          <div className="mx-auto h-14 w-14 bg-orange-500/10 border border-orange-500/30 rounded-2xl flex items-center justify-center text-orange-500 shadow-lg shadow-orange-500/5">
            <Scissors className="h-7 w-7 stroke-[2.5px] rotate-90" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-white tracking-[0.25em] font-display uppercase">
              Coletivo
            </h1>
            <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-[0.2em]">
              Barbearia · Agendamento Online
            </p>
          </div>
          <p className="text-xs text-neutral-400 leading-relaxed">
            {isLogin
              ? 'Entre para agendar seu horário ou gerenciar a barbearia.'
              : 'Crie sua conta para agendar serviços online.'}
          </p>
        </div>

        {error && <Alert tipo="erro">{error}</Alert>}

        {/* Formulário */}
        <form onSubmit={lidarComSubmetimento} className="space-y-4 text-xs">
          {!isLogin && (
            <div className="space-y-1.5">
              <label htmlFor="auth-nome" className="block text-neutral-400 font-bold uppercase tracking-wider text-[9px]">
                Nome completo
              </label>
              <div className={campoClass}>
                <User className="h-4 w-4 text-neutral-500 shrink-0" />
                <input
                  id="auth-nome"
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full bg-transparent focus:outline-none text-white placeholder:text-neutral-600"
                  autoComplete="name"
                  required={!isLogin}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-neutral-400 font-bold uppercase tracking-wider text-[9px]">
              E-mail
            </label>
            <div className={campoClass}>
              <Mail className="h-4 w-4 text-neutral-500 shrink-0" />
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seuemail@exemplo.com"
                className="w-full bg-transparent focus:outline-none text-white placeholder:text-neutral-600"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-senha" className="block text-neutral-400 font-bold uppercase tracking-wider text-[9px]">
              Senha
            </label>
            <div className={campoClass}>
              <Lock className="h-4 w-4 text-neutral-500 shrink-0" />
              <input
                id="auth-senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder={isLogin ? 'Sua senha' : 'Mínimo de 6 caracteres'}
                className="w-full bg-transparent focus:outline-none text-white placeholder:text-neutral-600"
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                required
              />
            </div>
          </div>

          {!isLogin && (
            <div className="space-y-1.5">
              <label htmlFor="auth-telefone" className="block text-neutral-400 font-bold uppercase tracking-wider text-[9px]">
                Celular/WhatsApp (opcional)
              </label>
              <div className={campoClass}>
                <Phone className="h-4 w-4 text-neutral-500 shrink-0" />
                <input
                  id="auth-telefone"
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(11) 99999-8888"
                  className="w-full bg-transparent focus:outline-none text-white placeholder:text-neutral-600"
                  autoComplete="tel"
                />
              </div>
            </div>
          )}

          <Button type="submit" loading={loading} className="w-full py-3.5 tracking-widest">
            {loading ? 'Entrando...' : isLogin ? 'Entrar' : 'Criar conta'}
          </Button>
        </form>

        {/* Alternar login/cadastro */}
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="text-[10px] text-neutral-500 hover:text-orange-500 font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            {isLogin ? 'Não tem uma conta? Cadastre-se' : 'Já possui uma conta? Entrar'}
          </button>
        </div>
      </div>
    </div>
  );
}
