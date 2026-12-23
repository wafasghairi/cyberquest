/*
  CyberQuest: badges.
  Rule types the engine understands:
    missions  - finish this many different missions   { type: 'missions', count: 1 }
    nohints   - finish any mission without hints      { type: 'nohints' }
    perfect   - score 100% on any mission             { type: 'perfect' }
    boss      - pass the boss mission of a world      { type: 'boss', world: 1 }
*/
CQ.data.badges = [
  { id: 'first-shift', icon: 'ID', name: 'First Shift', desc: 'Finish your first mission.', rule: { type: 'missions', count: 1 } },
  { id: 'clean-run', icon: '0H', name: 'Clean Run', desc: 'Finish a mission without using any hints.', rule: { type: 'nohints' } },
  { id: 'sharp-eye', icon: '100', name: 'Sharp Eye', desc: 'Score 100% on a mission.', rule: { type: 'perfect' } },
  { id: 'first-responder', icon: 'W1', name: 'First Responder', desc: 'Pass the World 1 boss mission.', rule: { type: 'boss', world: 1 } },
  { id: 'network-guardian', icon: 'W2', name: 'Network Guardian', desc: 'Pass the World 2 boss mission.', rule: { type: 'boss', world: 2 } },
  { id: 'root-access', icon: 'W3', name: 'Root Access', desc: 'Pass the World 3 boss mission.', rule: { type: 'boss', world: 3 } },
  { id: 'toolmaker', icon: 'W4', name: 'Toolmaker', desc: 'Pass the World 4 boss mission.', rule: { type: 'boss', world: 4 } },
  { id: 'codebreaker', icon: 'W5', name: 'Codebreaker', desc: 'Pass the World 5 boss mission.', rule: { type: 'boss', world: 5 } },
  { id: 'web-guardian', icon: 'W6', name: 'Web Guardian', desc: 'Pass the World 6 boss mission.', rule: { type: 'boss', world: 6 } },
  { id: 'night-watch', icon: 'W7', name: 'Night Watch', desc: 'Pass the World 7 boss mission.', rule: { type: 'boss', world: 7 } },
  { id: 'security-lead', icon: 'W8', name: 'Security Lead', desc: 'Pass the World 8 capstone.', rule: { type: 'boss', world: 8 } }
];
