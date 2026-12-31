// node --test tests/riglume.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const panel = readFileSync(new URL('../android/app/src/main/assets/www/widgets/riglume/panel.js', import.meta.url));
const { sampleOf, historyBuffer } = await import('data:text/javascript;base64,' + panel.toString('base64'));

test('uses the maximum valid core clock, physical RAM and decimal disk rates', () => {
  const row = sampleOf({ cpu: 0, ramUsedGb: 18.6, ramTotalGb: 32,
    cpuCores: [{clockMhz: 4100}, {clockMhz: 4820}, {clockMhz:null}],
    gpu: {util: 0, temp: null, power: 0} }, {name:'D:',readBps:842000000,writeBps:500000,tempC:0});
  assert.deepEqual([row.cpu,row.gpu,row.gpuTemp,row.power,row.clock,row.ram,row.read,row.write,row.diskTemp],
    ['0','0','—','0','4.82','58','842','0.5','0']);
});
test('labels OS clock separately and always prefers measured core clocks', () => {
  const os = sampleOf({cpuOsClockMhz: 3250});
  assert.deepEqual([os.clock, os.clockLabel], ['3.25', 'OS REPORTED']);
  assert.equal(sampleOf({cpuOsClockMhz: 3250}, null, true).clockLabel, '系统报告频率');
  const sensor = sampleOf({cpuOsClockMhz: 3250, cpuCores: [{clockMhz: 4250}]});
  assert.deepEqual([sensor.clock, sensor.clockLabel], ['4.25', 'MAX CORE']);
  assert.equal(sampleOf({cpuCores:[{clockMhz:4250}]}, null, true).clockLabel, '最高核心频率');
  assert.equal(sampleOf({cpuOsClockMhz: 0}).clock, '—');
});
test('missing sensors are never turned into zero', () => {
  const r = sampleOf({cpu:null,ramUsedGb:0,ramTotalGb:0}, null);
  for(const k of ['ram','cpu','gpu','power','drive','clock','read','write','diskTemp']) assert.equal(r[k],'—');
});
test('duplicate events, lost samples, restart and 60 second history bounds', () => {
  const h = historyBuffer();
  const add = (seq,runId='a',cpu=20) => h.add({seq,runId,cpu});
  assert.equal(add(1), true);
  assert.equal(add(1), false);
  add(2); add(4); add(5,'a',null); add(6);
  assert.equal(h.trace(0), 'M550 80.0L560 80.0M580 80.0M600 80.0');
  assert.equal(h.trace(1), '');
  add(1,'b',60);
  assert.equal(h.trace(0),'M600 40.0');
  for(let i=2;i<=130;i++) add(i,'b');
  assert.equal(h.trace(0).split(/[ML]/).length-1,61);
  add(500,'b');
  assert.equal(h.trace(0),'M600 80.0');
});
