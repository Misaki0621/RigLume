import { D, bridge, LOCALE, diskOf, online, pairedPcs, store, switchPc, transport } from '../../main.js';
import { W } from '../../registry.js';
import { mountRigLume } from './panel.js';

// Use the existing agent stream and the Android bridge. No extra polling or network access.
W.riglume = {
  needs: ['state'], bare: true,
  create(box, { o }) {
    const panel = mountRigLume(box, {
      locale: LOCALE, store, hosts: pairedPcs, selectHost: switchPc,
      cable: () => transport() === 'usb', nearby: bridge?.rigNearby,
    });
    function update() {
      const state = D.state;
      panel.update(state?.pc, {
        host: state?.host, disk: diskOf(state, o.drive), live: online !== false,
        link: transport() === 'usb' ? 'USB' : 'LAN',
      });
    }
    update();
    return { update, destroy: panel.destroy };
  },
};
