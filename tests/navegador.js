#!/usr/bin/env node
/* Abre o sistema no Chromium (Playwright), confere a tela vazia, abre o exemplo, passa por todas as telas,
   importa a planilha (se informada), exporta o Excel e tira capturas em tests/capturas/.
   Uso: node tests/navegador.js [caminho/da/planilha.xlsx]   (precisa de um servidor em http://localhost:8765) */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/';
const SHOTS = path.join(__dirname, 'capturas');
fs.mkdirSync(SHOTS, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await page.goto(BASE + '#/');
  await page.waitForSelector('.hero');
  console.log('abre vazio com a escolha:', await page.locator('.start-card').count() === 1, await page.evaluate(() => [Store.state.modulos.length, Store.state.projetos.length, Store.state.feriados.length]));
  await page.screenshot({ path: path.join(SHOTS, '0-inicio-vazio.png'), fullPage: true });
  await page.click('.start-card [data-act="exemplo"]');
  await page.click('.modal [data-ok]');
  await page.waitForTimeout(300);
  console.log('exemplo:', await page.evaluate(() => [Store.state.modulos.length, Store.state.projetos.length, Store.state.feriados.length]));
  await page.screenshot({ path: path.join(SHOTS, '0-inicio.png'), fullPage: true });
  for (const r of ['modulos', 'projetos', 'cronograma', 'alocacao', 'capacity', 'feriados', 'configuracoes', 'manual', 'manual/historico']) {
    await page.goto(BASE + '#/' + r);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SHOTS, r.replace('/', '-') + '.png'), fullPage: true });
  }
  // opções do cronograma
  await page.goto(BASE + '#/cronograma');
  await page.click('[data-act="cfg-meio"][data-v="divide"]');
  await page.click('[data-act="cfg-cal"][data-v="uteis"]');
  console.log('primeiro projeto (só dias úteis + divide) início:', await page.locator('table.table-sm tbody tr').first().locator('td').nth(4).innerText());
  await page.click('[data-act="cfg-cal"][data-v="feriados"]');
  await page.click('[data-act="cfg-meio"][data-v="inteiro"]');
  await page.click('[data-act="det-all"][data-v="1"]');
  await page.screenshot({ path: path.join(SHOTS, 'cronograma-detalhe.png'), fullPage: true });
  // capacity por projeto + tema escuro
  await page.goto(BASE + '#/capacity');
  await page.click('[data-act="cap-modo"][data-v="projetos"]');
  await page.click('#theme-btn');
  await page.screenshot({ path: path.join(SHOTS, 'capacity-projetos-escuro.png'), fullPage: true });
  await page.click('#theme-btn');
  // alocação: reaproveitamento
  await page.goto(BASE + '#/alocacao');
  await page.click('[data-act="det-all"][data-v="1"]');
  const r = page.locator('[data-act="al-reap"]').first();
  await r.fill('40'); await r.dispatchEvent('change');
  console.log('reaproveitado depois de editar:', await page.locator('[data-act="al-reap"]').first().inputValue(), await page.evaluate(() => Calc.alocacao(Store.state)[0].pessoas));
  await page.screenshot({ path: path.join(SHOTS, 'alocacao.png'), fullPage: true });
  // Excel
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.ds-topbar [data-act="excel"]')]);
  const xp = path.join(SHOTS, 'export.xlsx'); await dl.saveAs(xp);
  console.log('excel:', fs.statSync(xp).size, 'bytes');
  // importar planilha
  const arq = process.argv[2];
  if (arq) {
    await page.goto(BASE + '#/configuracoes');
    await page.setInputFiles('#file-xlsx', arq);
    await page.waitForSelector('.modal [data-ok]');
    await page.screenshot({ path: path.join(SHOTS, 'importar.png') });
    await page.click('.modal [data-ok]');
    await page.waitForTimeout(300);
    console.log('depois de importar:', await page.evaluate(() => [Store.state.modulos.length, Store.state.projetos.length, location.hash]));
  }
  // celular
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + '#/modulos'); await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOTS, 'celular-modulos.png'), fullPage: false });
  console.log(erros.length ? 'ERROS:\n' + erros.join('\n') : 'Sem erros no console.');
  await browser.close();
  process.exit(erros.length ? 1 : 0);
})();
