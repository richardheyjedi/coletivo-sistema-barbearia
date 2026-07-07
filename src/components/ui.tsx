import React, { useEffect } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  X,
  type LucideIcon,
} from 'lucide-react';

/* ============================================================
 * Primitivas de UI do Coletivo — fonte única de estilo para
 * botões, cards, campos, badges e estados de tela.
 * ============================================================ */

/* ---------- Botão ---------- */

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success' | 'ghost';
type ButtonSize = 'sm' | 'md';

const BTN_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-orange-500 hover:bg-orange-400 active:bg-orange-600 text-black font-black shadow-lg shadow-orange-500/10',
  secondary:
    'bg-[#1A1A1A] hover:bg-[#222222] border border-[#2A2A2A] hover:border-neutral-600 text-neutral-300 hover:text-white font-bold',
  danger:
    'bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-400 hover:text-red-300 font-bold',
  success:
    'bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-black font-black shadow-lg shadow-emerald-500/10',
  ghost:
    'text-neutral-400 hover:text-white hover:bg-[#1A1A1A] font-bold',
};

const BTN_SIZES: Record<ButtonSize, string> = {
  sm: 'text-[10px] px-3 py-1.5 rounded-lg gap-1.5',
  md: 'text-xs px-4 py-2.5 rounded-xl gap-2',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: LucideIcon;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  children,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center uppercase tracking-wider transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-orange-500 focus-visible:outline-offset-2 ${BTN_VARIANTS[variant]} ${BTN_SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" />
      ) : (
        Icon && <Icon className="h-3.5 w-3.5 shrink-0" />
      )}
      {children}
    </button>
  );
}

/* ---------- Card ---------- */

export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`bg-[#121212] border border-[#222222] rounded-2xl p-5 shadow-lg shadow-black/20 ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  icon: Icon,
  title,
  action,
  className = '',
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex justify-between items-center gap-3 border-b border-[#222222] pb-3.5 mb-4 ${className}`}>
      <h4 className="font-black text-white flex items-center gap-2 text-[11px] uppercase tracking-widest">
        {Icon && <Icon className="h-4 w-4 text-orange-500 shrink-0" />}
        {title}
      </h4>
      {action}
    </div>
  );
}

/* ---------- Campos de formulário ---------- */

export const inputClass =
  'w-full bg-[#1A1A1A] border border-[#262626] focus:border-orange-500 focus:outline-none rounded-xl p-3 text-white text-xs font-semibold placeholder:text-neutral-600 transition-colors';

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-neutral-400 font-bold uppercase tracking-wider text-[9px]">
        {label}
      </label>
      {children}
      {hint && <p className="text-[9px] text-neutral-600 font-semibold">{hint}</p>}
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className = '', ...rest } = props;
  return <input className={`${inputClass} ${className}`} {...rest} />;
}

/* ---------- Badge de status de agendamento ---------- */

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  PENDENTE: { label: 'Pendente', cls: 'bg-amber-500/10 text-amber-300 border-amber-500/30' },
  CONFIRMADO: { label: 'Confirmado', cls: 'bg-sky-500/10 text-sky-300 border-sky-500/30' },
  CONCLUIDO: { label: 'Concluído', cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' },
  CANCELADO: { label: 'Cancelado', cls: 'bg-neutral-800 text-neutral-400 border-neutral-700' },
  FALTOU: { label: 'Faltou', cls: 'bg-rose-500/10 text-rose-400 border-rose-500/30' },
};

export function StatusBadge({ status, className = '' }: { status: string; className?: string }) {
  const cfg = STATUS_CONFIG[status] ?? {
    label: status,
    cls: 'bg-neutral-800 text-neutral-400 border-neutral-700',
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border inline-flex items-center gap-1.5 whitespace-nowrap ${cfg.cls} ${className}`}
    >
      {cfg.label}
    </span>
  );
}

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'orange' | 'neutral' | 'red';
  className?: string;
}) {
  const tones = {
    orange: 'bg-orange-500/10 text-orange-400 border-orange-500/25',
    neutral: 'bg-[#1A1A1A] text-neutral-400 border-[#2A2A2A]',
    red: 'bg-red-500/10 text-red-400 border-red-500/25',
  };
  return (
    <span
      className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border inline-flex items-center gap-1 whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/* ---------- Alertas de feedback ---------- */

export function Alert({
  tipo,
  children,
  onClose,
}: {
  tipo: 'erro' | 'sucesso';
  children: React.ReactNode;
  onClose?: () => void;
}) {
  const isErro = tipo === 'erro';
  return (
    <div
      role="alert"
      className={`p-3.5 rounded-xl text-xs flex items-center gap-2.5 border font-semibold ${
        isErro
          ? 'bg-red-950/20 border-red-500/30 text-red-400'
          : 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400'
      }`}
    >
      {isErro ? (
        <AlertCircle className="h-4 w-4 shrink-0" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0" />
      )}
      <span className="flex-1">{children}</span>
      {onClose && (
        <button
          onClick={onClose}
          className="p-0.5 hover:text-white transition cursor-pointer"
          aria-label="Fechar aviso"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

/* ---------- Estados de tela ---------- */

export function Loading({ label = 'Carregando...' }: { label?: string }) {
  return (
    <div className="flex justify-center items-center gap-2.5 py-12 text-neutral-500 text-xs font-bold uppercase tracking-wider">
      <RefreshCw className="animate-spin h-4 w-4 text-orange-500" />
      {label}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="text-center py-10 px-6 border border-dashed border-[#2A2A2A] rounded-2xl flex flex-col items-center gap-2.5">
      {Icon && (
        <div className="h-11 w-11 bg-[#1A1A1A] border border-[#262626] rounded-xl flex items-center justify-center text-neutral-600">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <p className="text-xs font-bold text-neutral-300">{title}</p>
      {description && (
        <p className="text-[11px] text-neutral-500 max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="pt-1.5">{action}</div>}
    </div>
  );
}

/* ---------- Modal ---------- */

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md bg-[#121212] border border-[#2A2A2A] rounded-2xl shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center">
          <h3 className="font-black text-white text-xs uppercase tracking-widest">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 bg-[#1A1A1A] hover:bg-[#222222] border border-[#262626] text-neutral-400 hover:text-white rounded-lg transition cursor-pointer"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
