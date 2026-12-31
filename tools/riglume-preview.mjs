// node tools/riglume-preview.mjs <output.html>  — standalone design preview, no network or build tools.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('../android/app/src/main/assets/www/widgets/riglume/', import.meta.url);
const asset = name => readFileSync(new URL(name, dir), 'utf8');
const css = asset('widget.css');
const js = asset('panel.js').replace(/^export function /gm, 'function ');
if (!process.argv[2]?.endsWith('.html')) throw Error('Specify the output .html file');

function runDemo() {
  const names = ['ORBIT-01','STUDIO-02','MINI-03'];
  let selected = 0, seq = 0;
  const store = {
    get(k,d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } },
    set(k,v) { try { localStorage.setItem(k,JSON.stringify(v)); } catch {} },
  };
  const panel = mountRigLume(document.getElementById('stage'), {
    locale:'zh-CN', store, cable: () => false,
    hosts: () => names.map((name,i) => ({name,id:i,active:i===selected})),
    selectHost(host) { selected=host.id; draw(); },
  });
  function draw() {
    seq++;
    const x=seq+selected*7;
    const wave = Math.sin(x/4)*10 + Math.sin(x/2.13)*6 + Math.cos(x*2.7)*4;
    const cpu = [42,70,19][selected]+wave, util = [74,35,9][selected]+wave*.42;
    const disk = {name:['C:','D:','C:'][selected],tempC:41+selected,readBps:8e8+wave*25e6,writeBps:8e7+wave*3e6};
    const pc = {seq,runId:names[selected],cpu,cpuTemp:54+cpu*.16,
      cpuCores:[{clockMhz:4200+cpu*9}], ramUsedGb:[18.6,38.7,5.9][selected],ramTotalGb:[32,64,16][selected],
      gpu:{util,temp:selected===2?null:51+util*.23,power:selected===2?null:26+util*2.5,vramUsed:6.4,vramTotal:12}};
    panel.update(pc,{host:names[selected],link:'DEMO',disk,live:true});
  }
  for(let i=0;i<61;i++) draw();
  setInterval(() => { if (!document.hidden) draw(); },1000);
}
writeFileSync(process.argv[2], `<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>RigLume · 横屏主题预览</title><style>
*{box-sizing:border-box}html,body{margin:0;height:100%;background:#070b12;color:#c8d0dc;font-family:system-ui,sans-serif}
body{display:grid;place-content:center;gap:18px;padding:0 2vw}
#stage{width:min(96vw,190vh,1560px);aspect-ratio:20/9}
footer{font-size:14px;color:#b1bbcc;text-align:center;letter-spacing:.05em}
@media (orientation:portrait){#stage{width:94vw;height:86vh}footer{max-width:92vw;font-size:12px}}
@media (max-height:510px) and (orientation:landscape){body{padding:0}#stage{width:100vw;height:100vh}footer{display:none}}
${css}
</style></head><body><main id="stage"></main><footer>模拟数据　·　点主机名切换电脑　·　点右上角切换主题</footer>
<script>'use strict';
${js}
(${runDemo.toString()})();
</script></body></html>`);
