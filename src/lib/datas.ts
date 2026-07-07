/**
 * Utilitários de data/hora do frontend. Sempre no horário local do navegador —
 * nunca usar toISOString() para "hoje", pois retorna a data em UTC.
 */

export function hojeLocal(agora: Date = new Date()): string {
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function horaLocal(agora: Date = new Date()): string {
  const horas = String(agora.getHours()).padStart(2, '0');
  const minutos = String(agora.getMinutes()).padStart(2, '0');
  return `${horas}:${minutos}`;
}

/** "2026-07-07" -> "07/07/2026" */
export function formatarData(iso: string): string {
  return iso.split('-').reverse().join('/');
}

/** 45 -> "R$ 45,00" */
export function formatarPreco(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
