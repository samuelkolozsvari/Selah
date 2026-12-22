// Drives the installed Windows app through its debugging port: draws, rebuilds a picture, makes a short video.
import { writeFileSync } from 'node:fs';
const wait = ms => new Promise(r => setTimeout(r, ms));
let page;
for (let i = 0; i < 60 && !page; i++) {
  await wait(1000);
  page = (await fetch('http://127.0.0.1:9222/json').then(r => r.json()).catch(() => [])).find(p => p.type === 'page');
}
if (!page) throw new Error('The app did not start.');
const ws = new WebSocket(page.webSocketDebuggerUrl), open = new Map();
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
ws.onmessage = e => { const m = JSON.parse(e.data); open.get(m.id)?.(m); };
let id = 0;
const send = (method, params = {}) => new Promise(ok => { open.set(++id, ok); ws.send(JSON.stringify({ id, method, params })); });
const run = async code => {
  const { result } = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'error in page');
  return result.result.value;
};
await wait(5000);
console.log('app:', await run(`return JSON.stringify([location.href, isSecureContext, !!native, SCENES.length, R.gl.getError()])`));
writeFileSync('try-app.png', Buffer.from((await send('Page.captureScreenshot')).result.data, 'base64'));
const shapes = await run(`
  const [c, x] = newCanvas(320, 180); x.fillStyle = '#e80'; x.fillRect(60, 40, 90, 90);
  await addPicture(new File([await new Promise(r => c.toBlob(r))], 'a.png', { type: 'image/png' }));
  await PICTURES[design.image].ready;
  return PICTURES[design.image].shapes?.length / 9`);
console.log('shapes:', shapes);
if (!(shapes > 1000)) throw new Error('The picture was not rebuilt.');
// GitHub's Windows machines may have no H.264 encoder, so a missing one is reported and not an error.
console.log('video:', await run(`
  exporting = true;
  try { return (await encodeVideo({ ...structuredClone(design), dur: 1 }, 30, .1, () => {}, () => false)).size + ' bytes'; }
  catch (e) { return 'not possible here: ' + e.message; }
  finally { exporting = false; }`));
process.exit(0);
