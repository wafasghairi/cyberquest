/* CyberQuest: shared namespace and mission loader. Loaded first. */
window.CQ = window.CQ || {};
CQ.data = CQ.data || {};
CQ.missions = {};
CQ.games = {};

/* Every mission file calls this with its mission object. */
CQ.addMission = function (mission) {
  if (!mission || !mission.id || !Array.isArray(mission.steps)) {
    console.warn('CyberQuest: a mission file is missing its id or steps and was skipped.');
    return;
  }
  CQ.missions[mission.id] = mission;
};

CQ.loader = {
  /* Adds a <script> tag for every mission listed in data/worlds.js.
     Script tags work from a double-clicked index.html and on GitHub Pages. */
  loadMissions() {
    const files = [];
    CQ.data.worlds.forEach(w => (w.missions || []).forEach(m => files.push('data/missions/' + m.file)));
    return Promise.all(files.map(CQ.loader.loadScript));
  },

  loadScript(src) {
    return new Promise(resolve => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => { console.warn('CyberQuest: could not load ' + src); resolve(false); };
      document.head.appendChild(s);
    });
  }
};
