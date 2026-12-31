// node tools/riglume-preview.mjs <output.html>  — standalone design preview, no network or build tools.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('../android/app/src/main/assets/www/widgets/riglume/', import.meta.url);
const asset = name => readFileSync(new URL(name, dir), 'utf8');
const css = asset('widget.css');
const js = asset('panel.js').replace(/^export function /gm, 'function ');
if (!process.argv[2]?.endsWith('.html')) throw Error('Specify the output .html file');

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
${asset('demo.js')}
</script></body></html>`);
