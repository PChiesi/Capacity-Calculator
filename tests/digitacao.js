#!/usr/bin/env node
/* Digita e cola nos campos como uma pessoa: datas dd/mm/aaaa, números com vírgula, Tab entre campos
   e clique logo depois de editar. Uso: node tests/digitacao.js  (servidor em http://localhost:8765) */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/';
let ok = 0, falhas = 0;
const eq = (r, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) ok++; else { falhas++; console.log('  ✗', r, '→', JSON.stringify(a), '| esperado:', JSON.stringify(b)); } };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.goto(BASE + '#/');
  await page.click('.start-card [data-act="exemplo"]'); await page.click('.modal [data-ok]');
  const st = () => page.evaluate(() => Store.state);

  // 1) Digitar a data tecla por tecla, sem barras (o sistema põe as barras)
  await page.goto(BASE + '#/projetos'); await page.waitForTimeout(150);
  let f = page.locator('[data-act="proj-fim"]').first();
  await f.click(); await f.press('Control+a'); await page.keyboard.type('15032028', { delay: 40 });
  eq('barras automáticas', await f.inputValue(), '15/03/2028');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(100);
  eq('data digitada gravada', (await st()).projetos[0].fim, '2028-03-15');
  eq('Tab leva ao próximo elemento da linha (o foco não se perde)', await page.evaluate(() => document.activeElement !== document.body && document.querySelector('#view').contains(document.activeElement)), true);

  // 2) Digitar com barras
  f = page.locator('[data-act="proj-fim"]').nth(1);
  await f.click(); await f.press('Control+a'); await page.keyboard.type('01/12/2027', { delay: 30 });
  await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  eq('data com barras', (await st()).projetos[1].fim, '2027-12-01');

  // 3) Colar em vários formatos
  const formatos = [['2027-09-30', '2027-09-30'], ['30.09.2027', '2027-09-30'], ['5/9/27', '2027-09-05'], ['05092027', '2027-09-05'], ['  07/10/2027 00:00:00 ', '2027-10-07']];
  for (const [txt, iso] of formatos) {
    f = page.locator('[data-act="proj-fim"]').nth(2);
    await f.click(); await f.press('Control+a'); await page.keyboard.insertText(txt);
    await page.keyboard.press('Enter'); await page.waitForTimeout(80);
    eq('colar ' + txt.trim(), (await st()).projetos[2].fim, iso);
  }
  // 4) Data inválida: avisa e mantém a anterior
  f = page.locator('[data-act="proj-fim"]').nth(2);
  await f.click(); await f.press('Control+a'); await page.keyboard.type('31/02/2027');
  await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  eq('31/02 recusada', (await st()).projetos[2].fim, '2027-10-07');
  eq('campo volta ao valor anterior', await page.locator('[data-act="proj-fim"]').nth(2).inputValue(), '07/10/2027');
  eq('aviso na tela', await page.locator('.toast').last().innerText().then(t => t.includes('não é uma data')), true);

  // 5) Dias úteis: digitar, Tab, e clicar num botão logo depois de editar
  const d = page.locator('[data-act="proj-dias"]').first();
  await d.click(); await d.press('Control+a'); await page.keyboard.type('125', { delay: 40 });
  eq('número não some enquanto digita', await d.inputValue(), '125');
  await page.keyboard.press('Tab'); await page.waitForTimeout(100);
  eq('dias gravados', (await st()).projetos[0].dias, 125);
  eq('Tab depois dos dias vai para a data', await page.evaluate(() => document.activeElement.dataset.k), 'pf-' + (await st()).projetos[0].id);
  const n0 = (await st()).projetos.length;
  const d2 = page.locator('[data-act="proj-dias"]').nth(1);
  await d2.click(); await d2.press('Control+a'); await page.keyboard.type('90');
  await page.click('[data-act="proj-add"]'); await page.waitForTimeout(150);
  eq('clique logo depois de editar não se perde', (await st()).projetos.length, n0 + 1);
  eq('e o valor editado também foi gravado', (await st()).projetos[1].dias, 90);

  // 6) Número com vírgula e texto inválido
  await page.goto(BASE + '#/modulos'); await page.waitForTimeout(150);
  const it = page.locator('[data-act="item-dias"]').first();
  await it.click(); await it.press('Control+a'); await page.keyboard.type('2,5'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
  eq('vírgula decimal', (await st()).modulos[0].itens[0].dias, 2.5);
  await it.click(); await it.press('Control+a'); await page.keyboard.type('abc'); await page.keyboard.press('Enter'); await page.waitForTimeout(120);
  eq('texto inválido não apaga o número', (await st()).modulos[0].itens[0].dias, 2.5);

  // 7) Alocação e demandas: datas digitadas
  await page.goto(BASE + '#/alocacao'); await page.waitForTimeout(150);
  const di = page.locator('[data-act="dm-inicio"]').first();
  await di.click(); await di.press('Control+a'); await page.keyboard.type('02012027', { delay: 30 }); await page.keyboard.press('Tab'); await page.waitForTimeout(100);
  eq('início da demanda', (await st()).demandas[0].inicio, '2027-01-02');
  eq('Tab vai para o fim da demanda', await page.evaluate(() => document.activeElement.dataset.k), 'df-' + (await st()).demandas[0].id);
  await page.keyboard.type('30112027', { delay: 30 }); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  eq('fim da demanda', (await st()).demandas[0].fim, '2027-11-30');
  const r = page.locator('[data-act="al-reap"]').first();
  await page.click('[data-act="det-all"][data-v="1"]');
  await r.click(); await r.press('Control+a'); await page.keyboard.type('25%'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
  eq('reaproveitado com %', (await st()).projetos[0].modulos[(await st()).modulos[0].id].reap, 0.25);

  // 8) Capacity: mês e início do planejamento
  await page.goto(BASE + '#/capacity'); await page.waitForTimeout(150);
  const m = page.locator('[data-act="cfg-mes"]');
  await m.click(); await m.press('Control+a'); await page.keyboard.type('022027', { delay: 30 });
  eq('mês com barra automática', await m.inputValue(), '02/2027');
  await page.keyboard.press('Enter'); await page.waitForTimeout(80);
  eq('mês gravado', (await st()).config.mesInicio, '2027-02');
  await m.click(); await m.press('Control+a'); await page.keyboard.insertText('mar/2027'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
  eq('mês por extenso', (await st()).config.mesInicio, '2027-03');
  const ip = page.locator('[data-act="cfg-iniplan"]');
  await ip.click(); await page.keyboard.type('10032027', { delay: 30 }); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
  eq('início do planejamento', (await st()).config.inicioPlanejamento, '2027-03-10');
  await ip.click(); await ip.press('Control+a'); await page.keyboard.press('Backspace'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
  eq('apagar volta ao padrão', (await st()).config.inicioPlanejamento, '');
  const fm = page.locator('[data-act="fte-mes"]').nth(1);
  await fm.click(); await fm.press('Control+a'); await page.keyboard.type('4,5'); await page.keyboard.press('Tab'); await page.waitForTimeout(100);
  eq('FTE do mês com vírgula', Object.values((await st()).fteAtual)[0], 4.5);
  eq('Tab vai para o mês seguinte', await page.evaluate(() => document.activeElement.dataset.k), 'fm-' + (await page.evaluate(() => Calc.meses(Store.state.config)[2])));

  // 9) Calendário do navegador continua disponível
  await page.goto(BASE + '#/projetos'); await page.waitForTimeout(150);
  await page.evaluate(() => { const n = document.querySelector('.date-native'); n.value = '2028-01-20'; n.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.waitForTimeout(100);
  eq('data escolhida no calendário', (await st()).projetos[0].fim, '2028-01-20');

  // 10) Feriado novo digitado
  await page.goto(BASE + '#/feriados'); await page.waitForTimeout(150);
  await page.fill('#fer-data', '24/12/2027'); await page.click('[data-act="fer-add"]'); await page.waitForTimeout(100);
  eq('feriado digitado', (await st()).feriados.includes('2027-12-24'), true);

  console.log(erros.length ? 'ERROS:\n' + erros.join('\n') : 'Sem erros no console.');
  console.log(`\n${ok} conferências certas, ${falhas} diferenças.`);
  await browser.close();
  process.exit(falhas || erros.length ? 1 : 0);
})();
