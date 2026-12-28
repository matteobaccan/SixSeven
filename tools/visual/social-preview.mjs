/**
 * La social preview del repository: `.github/social-preview.png`, 1280×640.
 *
 * È l'immagine che GitHub mostra quando il link al repository viene condiviso.
 * L'avatar non è un disegno a parte: è un fotogramma del gioco vero, con la
 * sua aura, così l'anteprima invecchia insieme al modello e basta rilanciare
 * lo script per riallinearla.
 *
 * GitHub non offre un'API per impostarla: il file va caricato a mano da
 * Settings → General → Social preview. Qui lo si genera soltanto.
 *
 * Il carattere è quello di sistema, come nel gioco: su Windows è Segoe UI, ed
 * è lì che il file versionato è stato prodotto. Altrove il titolo esce con un
 * altro disegno delle lettere — va guardato prima di committarlo.
 *
 * Uso: node tools/visual/social-preview.mjs [url] [file.png]
 */
import { launch, stripForPosing, DEFAULT_URL } from './browser.mjs';

const url = process.argv[2] ?? DEFAULT_URL;
const shot = process.argv[3] ?? '.github/social-preview.png';

/** La bilancia a metà: una mano su e una giù, la posa che si riconosce. */
const CLIP = 'ClassicWeighing';
const SECONDS = 1.8;

const browser = await launch();

// Scena quadrata a doppia densità: il fotogramma viene rimpicciolito nella
// scheda, e i contorni restano netti.
const context = await browser.newContext({ viewport: { width: 640, height: 640 }, deviceScaleFactor: 2 });
const stage = await context.newPage();
await stage.goto(url, { waitUntil: 'networkidle' });
await stage.waitForSelector('#start:not(.is-hidden)', { timeout: 60_000 });
await stripForPosing(stage);
await stage.evaluate(() => {
  for (const selector of ['.panel', '.sensors', '#aura']) {
    const element = document.querySelector(selector);
    if (element) element.style.display = 'none';
  }
  // La scena a tutto schermo, senza il pannello sotto: l'inquadratura si
  // ricalcola sul ridimensionamento.
  const wrap = document.querySelector('.stage-wrap');
  Object.assign(wrap.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', borderRadius: '0' });
  window.dispatchEvent(new Event('resize'));
});
await stage.evaluate(
  ([clip, seconds]) => {
    window.sixSeven.halo.snap(0.85);
    window.sixSeven.animations.seek(clip, seconds);
  },
  [CLIP, SECONDS],
);
await stage.waitForTimeout(500);
const avatar = (await stage.screenshot()).toString('base64');
await context.close();

// I colori sono quelli di `src/style.css`: la scheda deve sembrare il gioco.
const card = `<!doctype html><html lang="it"><meta charset="utf-8">
<style>
*{box-sizing:border-box;margin:0}
body{width:1280px;height:640px;overflow:hidden;position:relative;
  background:linear-gradient(170deg,#fbf8f2 0%,#e8e0d2 100%);
  font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#23201c}
.avatar{position:absolute;right:-70px;top:10px;width:820px;height:820px;
  -webkit-mask-image:radial-gradient(closest-side,#000 62%,transparent 100%);
  mask-image:radial-gradient(closest-side,#000 62%,transparent 100%)}
.text{position:absolute;left:84px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center}
.kicker{font-size:23px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#405838}
h1{font-family:"Segoe UI Black","Segoe UI",system-ui,sans-serif;font-weight:900;font-size:124px;line-height:1;
  letter-spacing:-.035em;margin:8px 0 22px -5px;white-space:nowrap}
h1 span{color:#405838}
p{font-size:29px;line-height:1.35;color:#4a443c;max-width:600px;font-weight:500}
.aura{margin-top:30px;width:440px;background:rgba(255,255,255,.86);border:1px solid #ded5c6;border-radius:14px;
  padding:14px 18px 16px;box-shadow:0 2px 10px rgba(35,32,28,.08)}
.aura-head{display:flex;justify-content:space-between;font-size:20px;font-weight:700;letter-spacing:.1em;
  text-transform:uppercase;color:#6b6459}
.aura-head b{color:#23201c;font-size:24px;letter-spacing:0}
.aura-track{margin-top:9px;height:14px;border-radius:7px;background:#e6efe2;overflow:hidden}
.aura-bar{width:67%;height:100%;background:#405838;border-radius:7px}
.url{margin-top:26px;font-size:25px;font-weight:600;color:#2f4429}
</style>
<img class="avatar" src="data:image/png;base64,${avatar}">
<div class="text">
  <div class="kicker">Gioco web · avatar 3D</div>
  <h1>Six <span>Seven</span></h1>
  <p>L’avatar fa una mossa, tu la rifai davanti alla telecamera. Lui guarda, e commenta.</p>
  <div class="aura">
    <div class="aura-head"><span>Aura</span><b>67</b></div>
    <div class="aura-track"><div class="aura-bar"></div></div>
  </div>
  <div class="url">▶ matteobaccan.github.io/SixSeven</div>
</div>`;

const sheet = await browser.newPage({ viewport: { width: 1280, height: 640 } });
await sheet.setContent(card, { waitUntil: 'load' });
await sheet.screenshot({ path: shot });
console.log(`${CLIP} a ${SECONDS}s -> ${shot}`);
await browser.close();
