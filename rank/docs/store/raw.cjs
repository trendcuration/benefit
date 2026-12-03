const { chromium } = require('/home/deploy/.claude/skills/tistory-benefit/renderer/node_modules/playwright-core');
const fs = require('fs');
const OUT = __dirname + '/shots/';
const FONT = fs.readFileSync(__dirname + '/fonts/PretendardVariable.woff2').toString('base64');
const CSS = `@font-face{font-family:'PV';src:url(data:font/woff2;base64,${FONT}) format('woff2');font-weight:45 920;}
*{font-family:'PV',sans-serif !important;}`;
const HIDE = () => {
  for (const el of [...document.querySelectorAll('body *')]) {
    const cs = getComputedStyle(el); const t = (el.textContent||'').trim();
    if (cs.position === 'fixed' && /^(AIT|Ads|\[@apps)/.test(t) && t.length < 120) el.style.display = 'none';
    if (el.children.length === 0 && t.startsWith('[@apps-in-toss/devtools]')) { let a = el; while (a.parentElement && a.parentElement.textContent.trim() === t) a = a.parentElement; a.style.display = 'none'; }
  }
};
(async () => {
  const b = await chromium.launch({ executablePath: '/home/deploy/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', '--lang=ko-KR'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'ko-KR', reducedMotion: 'reduce' });
  await ctx.addInitScript(() => {
    localStorage.setItem('income-rank:age.v1', '30대');
    localStorage.setItem('income-rank:region.v1', '전국');
    localStorage.setItem('income-rank:review-asked.v1', '1');
  });
  const p = await ctx.newPage();
  const prep = async () => { await p.addStyleTag({ content: CSS }); await p.evaluate(HIDE); await p.waitForTimeout(700); };
  await p.goto('http://127.0.0.1:4318/'); await p.waitForTimeout(2500);
  await p.getByLabel('금액 입력 (만원)').fill('400'); await p.waitForTimeout(400);
  await prep(); await p.screenshot({ path: OUT + 'input.png' }); console.log('input');
  await p.getByRole('button', { name: '내 순위 확인하기' }).click();
  await p.waitForSelector('text=또래·우리 동네에서는?', { timeout: 20000 });
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: '+20%' }).click();
  await prep();
  const pos = await p.evaluate(() => {
    const y = (t) => { const el=[...document.querySelectorAll('h2,p,span')].find(e=>e.textContent.trim()===t); return el ? Math.round(el.getBoundingClientRect().top + scrollY) : null; };
    return { compare: y('또래·우리 동네에서는?'), net: y('세금 떼고 나면'), whatif: y('연봉이 오르면?'), numbers: y('숫자로 보면'), apt: y('이 돈이면 어디까지?'), h: document.documentElement.scrollHeight };
  });
  console.log(JSON.stringify(pos));
  await p.getByLabel('내 자금 (억원)').fill('3.5'); await p.waitForTimeout(400);
  await p.getByLabel('추가 대출 (억원)').fill('2'); await p.waitForTimeout(500); await p.getByRole('button', { name: '경기 상급지' }).click(); await p.waitForTimeout(900);
  await p.evaluate(() => { for (const el of document.querySelectorAll('div')) if (getComputedStyle(el).position === 'sticky') el.style.display = 'none'; });
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + 'result-full.png', fullPage: true }); console.log('result-full');
  await b.close();
})();
