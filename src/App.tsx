import React, { useState, useEffect } from 'react';
import { Scissors, LogOut, User, Calendar, Settings, ShieldAlert, Sparkles, LayoutDashboard, Database, BarChart3 } from 'lucide-react';
import { Usuario } from './types';
import AuthLayout from './components/AuthLayout';
import DashboardAdmin from './components/DashboardAdmin';
import GerenciarServicos from './components/GerenciarServicos';
import GerenciarBarbeiros from './components/GerenciarBarbeiros';
import PainelBarbeiro from './components/PainelBarbeiro';
import AgendamentoOnline from './components/AgendamentoOnline';
import DashboardCliente from './components/DashboardCliente';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [activeTab, setActiveTab] = useState<string>('');

  // Carregar dados de login persistidos
  useEffect(() => {
    const savedToken = localStorage.getItem('barbearia_token');
    const savedUser = localStorage.getItem('barbearia_usuario');

    if (savedToken && savedUser) {
      const parsedUser = JSON.parse(savedUser) as Usuario;
      setToken(savedToken);
      setUsuario(parsedUser);
      
      // Definir aba inicial dependendo da role
      definirAbaInicial(parsedUser.role);
    }
  }, []);

  const definirAbaInicial = (role: string) => {
    if (role === 'ADMIN') {
      setActiveTab('dashboard');
    } else if (role === 'BARBEIRO') {
      setActiveTab('minha-agenda');
    } else {
      setActiveTab('dashboard-cliente');
    }
  };

  const lidarComLoginSucesso = (novoToken: string, novoUsuario: Usuario) => {
    setToken(novoToken);
    setUsuario(novoUsuario);
    localStorage.setItem('barbearia_token', novoToken);
    localStorage.setItem('barbearia_usuario', JSON.stringify(novoUsuario));
    definirAbaInicial(novoUsuario.role);
  };

  const lidarComLogout = () => {
    setToken(null);
    setUsuario(null);
    localStorage.removeItem('barbearia_token');
    localStorage.removeItem('barbearia_usuario');
    setActiveTab('');
  };

  // Se não estiver logado, exibe tela de login/cadastro
  if (!token || !usuario) {
    return <AuthLayout onLoginSuccess={lidarComLoginSucesso} />;
  }
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-neutral-200 font-sans flex flex-col antialiased selection:bg-orange-500 selection:text-black">
      
      {/* HEADER PRINCIPAL */}
      <header className="bg-[#121212] border-b border-[#222222] py-4 px-4 sm:px-6 shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-orange-500/10 border border-orange-500/30 rounded-xl flex items-center justify-center text-orange-500 shadow-lg shadow-orange-500/5">
              <Scissors className="h-5 w-5 stroke-[2.5px] rotate-90" />
            </div>
            <div>
              <h1 className="font-black text-white text-base tracking-widest flex items-center gap-1.5 font-display uppercase">
                COLETIVO <Sparkles className="h-3.5 w-3.5 text-orange-500 animate-pulse" />
              </h1>
              <p className="text-[9px] text-neutral-400 font-bold tracking-widest uppercase">STUDIO & GESTÃO STREETWEAR</p>
            </div>
          </div>

          {/* User Profile Info & Logout */}
          <div className="flex items-center gap-4 text-xs">
            <div className="text-right space-y-0.5 bg-[#1A1A1A] border border-[#262626] px-3.5 py-1.5 rounded-xl">
              <div className="font-bold text-neutral-200 flex items-center gap-1.5 justify-end">
                <User className="h-3.5 w-3.5 text-neutral-400" /> {usuario.nome}
              </div>
              <span
                className={`text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  usuario.role === 'ADMIN'
                    ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                    : usuario.role === 'BARBEIRO'
                    ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
                    : 'bg-neutral-800 text-neutral-300 border border-neutral-700'
                }`}
              >
                {usuario.role}
              </span>
            </div>

            <button
              onClick={lidarComLogout}
              className="p-2.5 bg-[#1A1A1A] hover:bg-[#222222] hover:text-red-400 text-neutral-300 border border-[#262626] rounded-xl shadow-sm transition duration-200 flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] cursor-pointer"
              title="Sair do sistema"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>

        </div>
      </header>      {/* TABS DE NAVEGAÇÃO DE ACORDO COM A ROLE */}
      <nav className="bg-[#121212]/90 border-b border-[#222222] text-xs shadow-md py-2.5 sticky top-[73px] z-40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap gap-2">
          
          {/* Tabs ADMIN */}
          {usuario.role === 'ADMIN' && (
            <>
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`py-2 px-4 rounded-lg font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 transition duration-200 cursor-pointer border ${
                  activeTab === 'dashboard'
                    ? 'bg-orange-500 text-black border-orange-500 shadow-lg shadow-orange-500/15'
                    : 'text-neutral-300 border-[#222222] hover:bg-[#1C1C1C] hover:text-white hover:border-neutral-700'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" /> Dashboard Admin
              </button>
              <button
                onClick={() => setActiveTab('servicos')}
                className={`py-2 px-4 rounded-lg font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 transition duration-200 cursor-pointer border ${
                  activeTab === 'servicos'
                    ? 'bg-orange-500 text-black border-orange-500 shadow-lg shadow-orange-500/15'
                    : 'text-neutral-300 border-[#222222] hover:bg-[#1C1C1C] hover:text-white hover:border-neutral-700'
                }`}
              >
                <Database className="h-3.5 w-3.5" /> Serviços
              </button>
              <button
                onClick={() => setActiveTab('barbeiros')}
                className={`py-2 px-4 rounded-lg font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 transition duration-200 cursor-pointer border ${
                  activeTab === 'barbeiros'
                    ? 'bg-orange-500 text-black border-orange-500 shadow-lg shadow-orange-500/15'
                    : 'text-neutral-300 border-[#222222] hover:bg-[#1C1C1C] hover:text-white hover:border-neutral-700'
                }`}
              >
                <Settings className="h-3.5 w-3.5" /> Barbeiros & Escalas
              </button>
              <button
                onClick={() => setActiveTab('agendar-cliente')}
                className={`py-2 px-4 rounded-lg font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 transition duration-200 cursor-pointer border ${
                  activeTab === 'agendar-cliente'
                    ? 'bg-orange-500 text-black border-orange-500 shadow-lg shadow-orange-500/15'
                    : 'text-neutral-300 border-[#222222] hover:bg-[#1C1C1C] hover:text-white hover:border-neutral-700'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" /> Agendar Atendimento
              </button>
            </>
          )}

          {/* Tabs BARBEIRO */}
          {usuario.role === 'BARBEIRO' && (
            <button
              onClick={() => setActiveTab('minha-agenda')}
              className={`py-2 px-4 rounded-lg font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 transition duration-200 cursor-pointer border ${
                activeTab === 'minha-agenda'
                  ? 'bg-orange-500 text-black border-orange-500 shadow-lg shadow-orange-500/15'
                  : 'text-neutral-300 border-[#222222] hover:bg-[#1C1C1C] hover:text-white hover:border-neutral-700'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" /> Minha Agenda do Dia
            </button>
          )}

          {/* Tabs CLIENTE */}
          {usuario.role === 'CLIENTE' && (
            <>
              <button
                onClick={() => setActiveTab('dashboard-cliente')}
                className={`py-2 px-4 rounded-lg font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 transition duration-200 cursor-pointer border ${
                  activeTab === 'dashboard-cliente'
                    ? 'bg-orange-500 text-black border-orange-500 shadow-lg shadow-orange-500/15'
                    : 'text-neutral-300 border-[#222222] hover:bg-[#1C1C1C] hover:text-white hover:border-neutral-700'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" /> Meu Painel
              </button>
              <button
                onClick={() => setActiveTab('agendar-cliente')}
                className={`py-2 px-4 rounded-lg font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 transition duration-200 cursor-pointer border ${
                  activeTab === 'agendar-cliente'
                    ? 'bg-orange-500 text-black border-orange-500 shadow-lg shadow-orange-500/15'
                    : 'text-neutral-300 border-[#222222] hover:bg-[#1C1C1C] hover:text-white hover:border-neutral-700'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" /> Marcar Horário Online
              </button>
            </>
          )}

        </div>
      </nav>

      {/* CORPO DE CONTEÚDO DINÂMICO */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 transition-all duration-300">
        
        {/* Renderização de Abas ADMIN */}
        {usuario.role === 'ADMIN' && (
          <>
            {activeTab === 'dashboard' && <DashboardAdmin token={token} />}
            {activeTab === 'servicos' && <GerenciarServicos token={token} />}
            {activeTab === 'barbeiros' && <GerenciarBarbeiros token={token} />}
            {activeTab === 'agendar-cliente' && <AgendamentoOnline token={token} />}
          </>
        )}

        {/* Renderização de Abas BARBEIRO */}
        {usuario.role === 'BARBEIRO' && (
          <>
            {activeTab === 'minha-agenda' && usuario.barbeiroPerfilId && (
              <PainelBarbeiro
                token={token}
                barbeiroPerfilId={usuario.barbeiroPerfilId}
                nomeBarbeiro={usuario.nome}
              />
            )}
            {activeTab === 'minha-agenda' && !usuario.barbeiroPerfilId && (
              <div className="p-6 bg-red-500/10 border border-red-500/25 rounded-xl text-center space-y-2 text-xs">
                <ShieldAlert className="h-8 w-8 text-red-500 mx-auto" />
                <h4 className="font-bold text-red-400 text-sm">Perfil de Barbeiro Não Encontrado</h4>
                <p className="text-neutral-400 max-w-md mx-auto leading-relaxed">
                  Atenção: sua conta tem privilégios de barbeiro, mas não foi vinculada a um perfil físico. Solicite ao administrador que crie ou vincule seu perfil no sistema.
                </p>
              </div>
            )}
          </>
        )}

        {/* Renderização de Abas CLIENTE */}
        {usuario.role === 'CLIENTE' && (
          <>
            {activeTab === 'dashboard-cliente' && (
              <DashboardCliente
                token={token}
                usuario={usuario}
                onNavigateToSchedule={() => setActiveTab('agendar-cliente')}
              />
            )}
            {activeTab === 'agendar-cliente' && <AgendamentoOnline token={token} />}
          </>
        )}

      </main>

      {/* FOOTER */}
      <footer className="bg-[#121212] border-t border-[#222222] text-center py-5 text-[9px] text-neutral-500 font-mono tracking-widest uppercase">
        <p>© 2026 Coletivo. Desenvolvido com React, Express, SQLite & Prisma.</p>
      </footer>

    </div>
  );
}
