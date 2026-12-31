function runDemo() {
  const names = ['ORBIT-01','STUDIO-02','MINI-03'];
  let selected = 0, seq = 0;
  const store = {
    get(k,d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } },
    set(k,v) { try { localStorage.setItem(k,JSON.stringify(v)); } catch {} },
  };
  const panel = mountRigLume(document.getElementById('stage'), {
    locale:document.documentElement.lang, store, cable: () => false,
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
runDemo();
