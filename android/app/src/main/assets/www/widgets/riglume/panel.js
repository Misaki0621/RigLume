// Shared by the PhoneBox widget and the offline design preview. No network or bridge references here.
const palettes = [
  ['mist', '弥散玻璃 · 深', 'Glass · Dark', '#5a91be'],
  ['pearl', '弥散玻璃 · 浅', 'Glass · Light', '#d4ebff'],
  ['tint', '弥散玻璃 · 自选', 'Glass · Tint', '#a888eb'],
  ['y2k', 'Y2K', 'Y2K', '#b6ff42'],
  ['soft', '新拟物', 'Neumorphism', '#aebed2'],
  ['brutal', '新野兽派', 'Neo-brutalism', '#ffca25'],
  ['minimal', '极简', 'Minimal', '#20252a'],
];
const key = 'riglume-look-v1';
const validColor = color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
const numeric = Number.isFinite;
const fmt = (v, p = 0) => numeric(v) ? v.toFixed(p) : '—';
const percent = v => Math.min(100, Math.max(0, v));

export function sampleOf(pc, disk, zh = false) {
  const clocks = (pc?.cpuCores || []).map(c => c?.clockMhz).filter(v => numeric(v) && v > 0);
  const osClock = !clocks.length && numeric(pc?.cpuOsClockMhz) && pc.cpuOsClockMhz > 0;
  const mem = pc?.ramUsedGb, total = pc?.ramTotalGb;
  const rate = b => numeric(b) && b >= 0 ? fmt(b / 1e6, b < 10e6 ? 1 : 0) : '—';
  const gpu = pc?.gpu || pc?.gpus?.[0];
  return {
    cpu: fmt(pc?.cpu), cpuTemp: fmt(pc?.cpuTemp),
    clockLabel: osClock ? (zh ? '系统报告频率' : 'OS REPORTED') : (zh ? '最高核心频率' : 'MAX CORE'),
    clock: clocks.length ? fmt(Math.max(...clocks) / 1000, 2) : osClock ? fmt(pc.cpuOsClockMhz / 1000, 2) : '—',
    gpu: fmt(gpu?.util), gpuTemp: fmt(gpu?.temp), power: fmt(gpu?.power),
    vram: numeric(gpu?.vramUsed) && gpu.vramTotal > 0 ? fmt(gpu.vramUsed, 1) + ' / ' + fmt(gpu.vramTotal, 1) + ' GiB' : '—',
    ram: numeric(mem) && total > 0 ? fmt(percent(mem / total * 100)) : '—',
    capacity: fmt(mem, 1) + ' / ' + fmt(total, 1) + ' GiB',
    drive: disk?.name || '—', read: rate(disk?.readBps), write: rate(disk?.writeBps), diskTemp: fmt(disk?.tempC),
  };
}

// The same snapshot can arrive for a media change. Keep one point per CPU sample, and break the line over missing samples.
export function historyBuffer() {
  const points = [];
  let run, seq;
  function clear() { points.length = 0; seq = undefined; }
  return {
    clear,
    add(pc) {
      if (!pc) return false;
      if (pc.runId !== run) { clear(); run = pc.runId; }
      if (pc.seq != null && pc.seq === seq) return false;
      if (seq != null && pc.seq != null) {
        if (pc.seq < seq || pc.seq - seq > 60) clear();
        else for (let i = seq + 1; i < pc.seq; i++) points.push(null);
      }
      seq = pc.seq;
      points.push([pc.cpu, (pc.gpu || pc.gpus?.[0])?.util]);
      if (points.length > 61) points.splice(0, points.length - 61);
      return true;
    },
    trace(index) {
      let connected = false, path = '';
      points.forEach((p, i) => {
        const v = p?.[index];
        if (numeric(v)) path += (connected ? 'L' : 'M') + (61 - points.length + i) * 10 + ' ' + (100 - percent(v)).toFixed(1);
        connected = numeric(v);
      });
      return path;
    },
  };
}

export function mountRigLume(box, io) {
  const root = document.createElement('div');
  root.className = 'rl-panel';
  box.appendChild(root);
  const zh = /^zh/i.test(io.locale || '');
  const tr = (a, b) => zh ? a : b;
  const hist = historyBuffer();
  const saved = io.store.get(key, {}) || {};
  let theme = palettes.some(p => p[0] === saved.theme) ? saved.theme : 'mist';
  let tint = validColor(saved.tint) ? saved.tint : '#9967ed';
  const hero = (id, label, metric, unit) => `
    <section class="rl-card rl-${id}">
      <div class="rl-label"><i></i>${id.toUpperCase()}<small>${id === 'cpu' ? '<span data-k="clockLabel"></span>' : 'VRAM <span data-k="vram"></span>'}</small></div>
      <div class="rl-line"><div class="rl-load"><strong data-k="${id}"></strong><em>%</em></div>
        <div class="rl-values"><span><b data-k="${metric}"></b> ${unit}</span><span><b data-k="${id}Temp"></b> °C</span></div>
      </div>
      <div class="rl-plot"><svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.3" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg></div>
      <div class="rl-axis"><span>−60 s</span><span>${label}</span></div>
    </section>`;
  // Only static labels enter this template. Computer and drive names are assigned using textContent.
  root.innerHTML = `<header class="rl-head">
    <div class="rl-logo"><i></i>RigLume</div>
    <button type="button" class="rl-host"><span data-k="host"></span> ▾</button>
    <span class="rl-live" data-k="link"></span>
    <button type="button" class="rl-looks"><i></i>${tr('主题','Theme')}</button>
  </header>
  <div class="rl-grid">
    ${hero('cpu','CPU','clock','GHz')}${hero('gpu','GPU','power','W')}
    <section class="rl-card rl-ram">
      <div class="rl-label"><i></i>RAM<small data-k="capacity"></small></div>
      <div class="rl-line"><div class="rl-load"><strong data-k="ram"></strong><em>%</em></div><div class="rl-meter"><i></i></div></div>
    </section>
    <section class="rl-card rl-drive">
      <div class="rl-label"><i></i>DISK <span data-k="drive"></span><small><b data-k="diskTemp"></b> °C</small></div>
      <div class="rl-line"><span><em>↓</em> <b data-k="read"></b> MB/s</span><span><em>↑</em> <b data-k="write"></b> MB/s</span></div>
    </section>
  </div><div class="rl-menu" hidden></div>`;
  const q = s => root.querySelector(s);
  const fields = new Map(Array.from(root.querySelectorAll('[data-k]'), n => [n.dataset.k, n]));
  const paths = root.querySelectorAll('.rl-plot path'), meter = q('.rl-meter i'), menu = q('.rl-menu');
  const set = (name, value) => {
    const node = fields.get(name);
    if (node.textContent !== value) node.textContent = value;
  };
  function apply() {
    root.dataset.look = theme;
    const rgb = tint.slice(1).match(/../g).map(x => parseInt(x, 16));
    root.style.setProperty('--rl-tint', rgb.join(','));
    for (const b of menu.querySelectorAll('[data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === theme));
  }
  function choose(id) {
    theme = id;
    apply();
    io.store.set(key, { theme, tint });
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = root;
    if (w && h) {
      const upright = w < h * 1.16;
      root.classList.toggle('rl-tall', upright);
      root.style.fontSize = Math.min(w / (upright ? 40 : 76), h / (upright ? 68 : 35)) + 'px';
    }
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  observer?.observe(root);
  window.addEventListener('resize', resize);
  function close() { menu.hidden = true; menu.textContent = ''; }
  function button(title, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = title;
    b.onclick = fn;
    menu.appendChild(b);
    return b;
  }
  function open(kind) {
    const toggleOff = !menu.hidden && menu.dataset.kind === kind;
    close();
    if (toggleOff) return;
    menu.dataset.kind = kind;
    menu.hidden = false;
    if (kind === 'hosts') {
      const hosts = io.hosts();
      if (io.cable() || !hosts.length) {
        button(io.cable() ? tr('USB 连接中','USB connected') : tr('暂无已配对电脑','No paired PCs'), close);
      } else for (const pc of hosts) {
        button((pc.active ? '●  ' : '') + (pc.name || 'PC'), () => {
          close();
          if (!pc.active && !io.cable()) io.selectHost(pc);
        });
      }
      if (io.nearby && !io.cable()) button(tr('查找附近电脑', 'Find nearby PCs'), () => { close(); io.nearby(); });
    } else {
      for (const [id, cn, en, color] of palettes) {
        const b = button(zh ? cn : en, () => { choose(id); close(); });
        b.dataset.look = id;
        b.style.setProperty('--chip', id === 'tint' ? tint : color);
      }
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.value = tint;
      picker.setAttribute('aria-label', tr('自选弥散色','Glass tint'));
      picker.oninput = () => {
        if (!validColor(picker.value)) return;
        tint = picker.value;
        choose('tint');
        q('button[data-look="tint"]').style.setProperty('--chip', tint);
      };
      menu.appendChild(picker);
      apply();
    }
    const done = button('×', close);
    done.setAttribute('aria-label', tr('关闭','Close'));
    done.className = 'rl-close';
  }
  q('.rl-looks').onclick = () => open('looks');
  q('.rl-host').onclick = () => open('hosts');
  root.addEventListener('click', e => {
    e.stopPropagation();
    if (!e.target.closest('button, .rl-menu')) close();
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  let lastHost, lastTime = 0, stale;
  function offline() {
    if (stale) return;
    set('link', 'OFFLINE');
    root.classList.add('rl-offline');
    stale = true;
  }
  function check() { if (Date.now() - lastTime > 4500) offline(); }
  const timer = setInterval(check, 1500);
  apply();
  resize();
  function update(pc, { host, link, live, disk }) {
    if (!observer) resize();
    if (host !== lastHost) {
      hist.clear();
      for (const path of paths) path.setAttribute('d', '');
      lastHost = host;
      close();
    }
    set('host', host || 'PC');
    const changed = hist.add(pc);
    if (changed) {
      lastTime = Date.now();
      paths.forEach((path, i) => path.setAttribute('d', hist.trace(i)));
    }
    const data = sampleOf(pc, disk, zh);
    for (const [name, value] of Object.entries(data)) set(name, value);
    meter.style.width = (data.ram === '—' ? 0 : data.ram) + '%';
    if (pc && live && Date.now() - lastTime <= 4500) {
      stale = false;
      root.classList.remove('rl-offline');
      set('link', link);
    } else offline();
  }
  return {
    update,
    destroy() { observer?.disconnect(); window.removeEventListener('resize', resize); clearInterval(timer); root.remove(); },
  };
}
