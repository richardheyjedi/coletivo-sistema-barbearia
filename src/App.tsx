import React, { useState, useEffect } from 'react';
import {
  Scissors,
  LogOut,
  Calendar,
  Settings,
  ShieldAlert,
  LayoutDashboard,
  Database,
  KeyRound,
  type LucideIcon,
} from 'lucide-react';
import { Usuario } from './types';
import AuthLayout from './components/AuthLayout';
import DashboardAdmin from './components/DashboardAdmin';
import GerenciarServicos from './components/GerenciarServicos';
import GerenciarBarbeiros from './components/GerenciarBarbeiros';
import PainelBarbeiro from './components/PainelBarbeiro';
import AgendamentoOnline from './components/AgendamentoOnline';
import DashboardCliente from './components/DashboardCliente';
import AlterarSenhaModal from './components/AlterarSenhaModal';

interface TabDef {
  id: string;
  label: string;
  icon: LucideIcon;
}

const TABS_POR_ROLE: Record<string, TabDef[]> = {
  ADMIN: [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'servicos', label: 'Serviços', icon: Database },
    { id: 'barbeiros', label: 'Barbeiros & Escalas', icon: Settings },
    { id: 'agendar-cliente', label: 'Agendar Atendimento', icon: Calendar },
  ],
  BARBEIRO: [{ id: 'minha-agenda', label: 'Minha Agenda', icon: Calendar }],
  CLIENTE: [
    { id: 'dashboard-cliente', label: 'Meu Painel', icon: LayoutDashboard },
    { id: 'agendar-cliente', label: 'Agendar Horário', icon: Calendar },
  ],
};

const ROLE_LABEL: Record<string, { label: string; cls: string }> = {
  ADMIN: { label: 'Admin', cls: 'bg-red-500/10 text-red-400 border-red-500/25' },
  BARBEIRO: { label: 'Barbeiro', cls: 'bg-orange-500/10 text-orange-400 border-orange-500/25' },
  CLIENTE: { label: 'Cliente', cls: 'bg-neutral-800 text-neutral-300 border-neutral-700' },
};

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [activeTab, setActiveTab] = useState<string>('');
  const [mostrarAlterarSenha, setMostrarAlterarSenha] = useState(false);

  // Restaurar sessão persistida
  useEffect(() => {
    const savedToken = localStorage.getItem('barbearia_token');
    const savedUser = localStorage.getItem('barbearia_usuario');

    if (savedToken && savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser) as Usuario;
        setToken(savedToken);
        setUsuario(parsedUser);
        setActiveTab(TABS_POR_ROLE[parsedUser.role]?.[0]?.id ?? '');
      } catch {
        localStorage.removeItem('barbearia_token');
        localStorage.removeItem('barbearia_usuario');
      }
    }
  }, []);

  const lidarComLoginSucesso = (novoToken: string, novoUsuario: Usuario) => {
    setToken(novoToken);
    setUsuario(novoUsuario);
    localStorage.setItem('barbearia_token', novoToken);
    localStorage.setItem('barbearia_usuario', JSON.stringify(novoUsuario));
    setActiveTab(TABS_POR_ROLE[novoUsuario.role]?.[0]?.id ?? '');
  };

  const lidarComLogout = () => {
    setToken(null);
    setUsuario(null);
    localStorage.removeItem('barbearia_token');
    localStorage.removeItem('barbearia_usuario');
    setActiveTab('');
  };

  if (!token || !usuario) {
    return <AuthLayout onLoginSuccess={lidarComLoginSucesso} />;
  }

  const tabs = TABS_POR_ROLE[usuario.role] ?? [];
  const roleBadge = ROLE_LABEL[usuario.role] ?? ROLE_LABEL.CLIENTE;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-neutral-200 font-sans flex flex-col antialiased">

      {/* Cabeçalho */}
      <header className="bg-[#121212] border-b border-[#222222] py-3.5 px-4 sm:px-6 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-3">

          {/* Marca */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 bg-orange-500/10 border border-orange-500/30 rounded-xl flex items-center justify-center text-orange-500 shrink-0">
              <Scissors className="h-5 w-5 stroke-[2.5px] rotate-90" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-white text-sm tracking-[0.25em] font-display uppercase leading-tight">
                Coletivo
              </h1>
              <p className="text-[9px] text-neutral-500 font-bold tracking-[0.18em] uppercase">
                Barbearia · Gestão & Agenda
              </p>
            </div>
          </div>

          {/* Usuário e ações */}
          <div className="flex items-center gap-2 text-xs shrink-0">
            <div className="hidden sm:flex items-center gap-2.5 bg-[#1A1A1A] border border-[#262626] pl-3.5 pr-2.5 py-1.5 rounded-xl">
              <div className="text-right leading-tight">
                <div className="font-bold text-neutral-200 text-[11px]">{usuario.nome}</div>
                <span
                  className={`text-[8px] font-black px-1.5 py-px rounded uppercase tracking-wider border inline-block mt-0.5 ${roleBadge.cls}`}
                >
                  {roleBadge.label}
                </span>
              </div>
            </div>

            <button
              onClick={() => setMostrarAlterarSenha(true)}
              className="p-2.5 bg-[#1A1A1A] hover:bg-[#222222] hover:text-orange-400 text-neutral-400 border border-[#262626] rounded-xl transition-colors cursor-pointer"
              title="Alterar senha"
              aria-label="Alterar senha"
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>

            <button
              onClick={lidarComLogout}
              className="p-2.5 bg-[#1A1A1A] hover:bg-[#222222] hover:text-red-400 text-neutral-400 border border-[#262626] rounded-xl transition-colors flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] cursor-pointer"
              title="Sair do sistema"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Navegação por abas */}
      <nav className="bg-[#121212]/90 border-b border-[#222222] py-2.5 sticky top-[65px] z-40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap gap-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`py-2 px-4 rounded-lg font-black uppercase tracking-wider text-[10px] flex items-center gap-1.5 transition-colors duration-150 cursor-pointer border ${
                activeTab === id
                  ? 'bg-orange-500 text-black border-orange-500 shadow-lg shadow-orange-500/15'
                  : 'text-neutral-400 border-[#222222] hover:bg-[#1C1C1C] hover:text-white hover:border-neutral-700'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </nav>

      {/* Conteúdo */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        {usuario.role === 'ADMIN' && (
          <>
            {activeTab === 'dashboard' && <DashboardAdmin token={token} />}
            {activeTab === 'servicos' && <GerenciarServicos token={token} />}
            {activeTab === 'barbeiros' && <GerenciarBarbeiros token={token} />}
            {activeTab === 'agendar-cliente' && <AgendamentoOnline token={token} />}
          </>
        )}

        {usuario.role === 'BARBEIRO' && activeTab === 'minha-agenda' && (
          usuario.barbeiroPerfilId ? (
            <PainelBarbeiro
              token={token}
              barbeiroPerfilId={usuario.barbeiroPerfilId}
              nomeBarbeiro={usuario.nome}
            />
          ) : (
            <div className="p-6 bg-red-500/10 border border-red-500/25 rounded-2xl text-center space-y-2 text-xs">
              <ShieldAlert className="h-8 w-8 text-red-500 mx-auto" />
              <h4 className="font-bold text-red-400 text-sm">Perfil de barbeiro não encontrado</h4>
              <p className="text-neutral-400 max-w-md mx-auto leading-relaxed">
                Sua conta tem papel de barbeiro, mas não está vinculada a um perfil.
                Peça ao administrador para criar ou vincular seu perfil no sistema.
              </p>
            </div>
          )
        )}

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

      {/* Rodapé */}
      <footer className="bg-[#121212] border-t border-[#222222] text-center py-5 text-[9px] text-neutral-600 font-bold tracking-[0.2em] uppercase">
        <p>© {new Date().getFullYear()} Coletivo Barbearia</p>
      </footer>

      {mostrarAlterarSenha && (
        <AlterarSenhaModal token={token} onClose={() => setMostrarAlterarSenha(false)} />
      )}
    </div>
  );
}
