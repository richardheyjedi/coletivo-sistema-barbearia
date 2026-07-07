const FUSO_BARBEARIA = 'America/Sao_Paulo';

/**
 * Data atual no fuso da barbearia, no formato YYYY-MM-DD.
 * Não usar toISOString() para isso: ela retorna a data em UTC e, entre 21h e
 * meia-noite no horário de Brasília, cairia no dia seguinte.
 */
export function hojeLocal(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO_BARBEARIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

/**
 * Hora atual no fuso da barbearia, no formato HH:MM.
 */
export function horaLocal(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO_BARBEARIA,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(agora);
}
