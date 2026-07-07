import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hojeLocal, horaLocal } from '../src/utils/data';
import { timeToMinutes, minutesToTime } from '../src/services/slotService';

test('hojeLocal usa o fuso de São Paulo, não UTC', () => {
  // 2026-07-08 01:30 UTC ainda é 2026-07-07 22:30 em São Paulo (UTC-3)
  const madrugadaUtc = new Date('2026-07-08T01:30:00Z');
  assert.equal(hojeLocal(madrugadaUtc), '2026-07-07');

  // Meio-dia UTC é o mesmo dia em São Paulo
  const meioDiaUtc = new Date('2026-07-08T12:00:00Z');
  assert.equal(hojeLocal(meioDiaUtc), '2026-07-08');
});

test('horaLocal converte UTC para o horário de São Paulo em HH:MM', () => {
  const madrugadaUtc = new Date('2026-07-08T01:30:00Z');
  assert.equal(horaLocal(madrugadaUtc), '22:30');

  const manhaUtc = new Date('2026-07-08T12:05:00Z');
  assert.equal(horaLocal(manhaUtc), '09:05');
});

test('timeToMinutes e minutesToTime são inversas', () => {
  assert.equal(timeToMinutes('09:30'), 570);
  assert.equal(minutesToTime(570), '09:30');
  assert.equal(timeToMinutes('00:00'), 0);
  assert.equal(minutesToTime(0), '00:00');
  assert.equal(timeToMinutes('18:45'), 1125);
  assert.equal(minutesToTime(1125), '18:45');
});

test('detecção de sobreposição de intervalos (mesma regra usada no agendamento)', () => {
  const sobrepoe = (aIni: number, aFim: number, bIni: number, bFim: number) =>
    Math.max(aIni, bIni) < Math.min(aFim, bFim);

  // 09:00-09:30 vs 09:30-10:00 — encostados, não sobrepõem
  assert.equal(sobrepoe(540, 570, 570, 600), false);
  // 09:00-10:00 vs 09:30-10:30 — sobrepõem
  assert.equal(sobrepoe(540, 600, 570, 630), true);
  // 09:00-10:00 contém 09:15-09:45
  assert.equal(sobrepoe(540, 600, 555, 585), true);
});
