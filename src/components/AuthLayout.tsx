import React, { useState } from 'react';
import { Scissors, Mail, Lock, User, Phone, Check, RefreshCw, AlertCircle, Sparkles } from 'lucide-react';
import { Usuario } from '../types';

interface AuthLayoutProps {
  onLoginSuccess: (token: string, usuario: Usuario) => void;
}

export default function AuthLayout({ onLoginSuccess }: AuthLayoutProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form Fields
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [telefone, setTelefone] = useState('');

  const lidarComSubmetimento = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (isLogin) {
      if (!email.trim() || !senha.trim()) {
        setError('Por favor, preencha todos os campos.');
        return;
      }
    } else {
      if (!nome.trim() || !email.trim() || !senha.trim()) {
        setError('Por favor, preencha nome, e-mail e senha.');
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
        throw new Error(data.error || 'Ocorreu um erro ao processar a solicitação.');
      }

      if (isLogin) {
        setSuccess('Login efetuado! Redirecionando...');
        setTimeout(() => {
          onLoginSuccess(data.token, data.usuario);
        }, 1000);
      } else {
        setSuccess('Cadastro concluído com sucesso!');
        setTimeout(() => {
          // Após cadastrar, faz login automático
          onLoginSuccess(data.token, data.usuario);
        }, 1000);
      }
    } catch (err: any) {
      setError(err.message || 'Falha de conexão com o servidor.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] p-4 font-sans selection:bg-orange-500 selection:text-black">
      
      {/* Container Principal */}
      <div className="w-full max-w-md bg-[#121212] border border-[#222222] rounded-2xl shadow-2xl overflow-hidden p-6 sm:p-8 space-y-6">
        
        {/* LOGO E TEXTOS DE BOAS-VINDAS */}
        <div className="text-center space-y-3">
          <div className="mx-auto h-14 w-14 bg-orange-500/10 border border-orange-500/30 rounded-2xl flex items-center justify-center text-orange-500 shadow-lg shadow-orange-500/5">
            <Scissors className="h-7 w-7 stroke-[2.5px] rotate-90" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-widest flex items-center justify-center gap-1.5 font-display uppercase">
              COLETIVO <Sparkles className="h-4.5 w-4.5 text-orange-500" />
            </h2>
            <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">
              {isLogin ? 'Faça login para gerenciar ou marcar horários' : 'Crie sua conta para agendar serviços online'}
            </p>
          </div>
        </div>

        {/* ERROS E SUCESSOS */}
        {error && (
          <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
            <span className="font-semibold">{error}</span>
          </div>
        )}
        {success && (
          <div className="p-3 bg-orange-950/20 border border-orange-500/30 rounded-xl text-orange-400 text-xs flex items-center gap-2">
            <Check className="h-4 w-4 text-orange-500 shrink-0" />
            <span className="font-bold uppercase tracking-wider">{success}</span>
          </div>
        )}

        {/* FORMULÁRIO */}
        <form onSubmit={lidarComSubmetimento} className="space-y-4 text-xs">
          
          {/* Nome (Apenas Cadastro) */}
          {!isLogin && (
            <div className="space-y-1.5">
              <label className="block text-neutral-400 font-bold uppercase tracking-wider text-[9px]">Nome Completo</label>
              <div className="flex gap-2.5 bg-[#1A1A1A] border border-[#262626] rounded-xl p-3 items-center focus-within:border-orange-500 transition">
                <User className="h-4 w-4 text-neutral-500 shrink-0" />
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full bg-transparent focus:outline-none text-white placeholder:text-neutral-600"
                  required={!isLogin}
                />
              </div>
            </div>
          )}

          {/* E-mail */}
          <div className="space-y-1.5">
            <label className="block text-neutral-400 font-bold uppercase tracking-wider text-[9px]">E-mail</label>
            <div className="flex gap-2.5 bg-[#1A1A1A] border border-[#262626] rounded-xl p-3 items-center focus-within:border-orange-500 transition">
              <Mail className="h-4 w-4 text-neutral-500 shrink-0" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Ex: cliente@email.com"
                className="w-full bg-transparent focus:outline-none text-white placeholder:text-neutral-600 font-mono"
                required
              />
            </div>
          </div>

          {/* Senha */}
          <div className="space-y-1.5">
            <label className="block text-neutral-400 font-bold uppercase tracking-wider text-[9px]">Senha</label>
            <div className="flex gap-2.5 bg-[#1A1A1A] border border-[#262626] rounded-xl p-3 items-center focus-within:border-orange-500 transition">
              <Lock className="h-4 w-4 text-neutral-500 shrink-0" />
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Sua senha secreta"
                className="w-full bg-transparent focus:outline-none text-white placeholder:text-neutral-600"
                required
              />
            </div>
          </div>

          {/* Telefone/WhatsApp (Apenas Cadastro) */}
          {!isLogin && (
            <div className="space-y-1.5">
              <label className="block text-neutral-400 font-bold uppercase tracking-wider text-[9px]">Celular/WhatsApp (Opcional)</label>
              <div className="flex gap-2.5 bg-[#1A1A1A] border border-[#262626] rounded-xl p-3 items-center focus-within:border-orange-500 transition">
                <Phone className="h-4 w-4 text-neutral-500 shrink-0" />
                <input
                  type="text"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="Ex: (11) 99999-8888"
                  className="w-full bg-transparent focus:outline-none text-white placeholder:text-neutral-600 font-mono"
                />
              </div>
            </div>
          )}

          {/* Botão de Envio */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-orange-500 hover:bg-orange-600 disabled:bg-[#1C1C1C] disabled:text-neutral-600 active:bg-orange-700 text-black font-black uppercase tracking-widest rounded-xl shadow-lg shadow-orange-500/10 transition duration-200 flex items-center justify-center gap-2 text-xs cursor-pointer"
          >
            {loading ? (
              <>
                <RefreshCw className="animate-spin h-4 w-4 text-black" />
                Carregando...
              </>
            ) : isLogin ? (
              'Entrar no Coletivo'
            ) : (
              'Finalizar Cadastro'
            )}
          </button>
        </form>

        {/* SELETOR DE MUDANÇA DE ABA */}
        <div className="text-center pt-2">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
              setSuccess('');
            }}
            className="text-[10px] text-neutral-500 hover:text-orange-500 font-bold uppercase tracking-wider transition duration-200 underline"
          >
            {isLogin ? 'Não tem uma conta? Cadastre-se' : 'Já possui uma conta? Faça Login'}
          </button>
        </div>

        {/* DEMO LOGINS EXTRA INFO */}
        {isLogin && (
          <div className="p-3 bg-[#1A1A1A]/50 border border-[#222222] rounded-xl space-y-1.5 text-[10px] text-neutral-400 leading-normal">
            <p className="font-bold text-orange-500 mb-1 uppercase tracking-wider">💡 Credenciais de Teste Rápido:</p>
            <p>• <b className="text-neutral-200">Admin:</b> admin@barbearia.com / admin123</p>
            <p>• <b className="text-neutral-200">Barbeiro 1:</b> carlos@barbearia.com / barbeiro123</p>
            <p>• <b className="text-neutral-200">Barbeiro 2:</b> marcos@barbearia.com / barbeiro123</p>
            <p>• <b className="text-neutral-200">Cliente 1:</b> pedro@cliente.com / cliente123</p>
          </div>
        )}

      </div>
    </div>
  );
}
