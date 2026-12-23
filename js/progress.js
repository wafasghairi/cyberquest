/* CyberQuest: XP, ranks, unlocking and badges */
CQ.progress = (() => {
  const st = () => CQ.state.get();
  const PASS_MARK = 70; // % needed to pass a boss mission

  function rank(xp) {
    const ranks = CQ.data.ranks;
    let i = 0;
    while (i + 1 < ranks.length && xp >= ranks[i + 1].xp) i++;
    return { current: ranks[i], next: ranks[i + 1] || null, index: i };
  }

  function spendXp(n) {
    const spent = Math.min(st().xp, n);
    st().xp -= spent;
    CQ.state.save();
    return spent;
  }

  const world = n => CQ.data.worlds.find(w => w.n === n);

  /* Missions of a world that actually loaded, in manifest order. */
  function missionsOf(n) {
    return (world(n).missions || []).map(m => CQ.missions[m.id]).filter(Boolean);
  }

  const worldUnlocked = n => n === 1 || !!st().bosses['w' + (n - 1)];
  const completed = id => !!st().missions[id];

  /* How many missions of a world are done. A boss only counts once it has been passed. */
  const doneCount = n => missionsOf(n).filter(m => (m.boss ? !!st().bosses['w' + n] : completed(m.id))).length;

  function missionUnlocked(id) {
    const m = CQ.missions[id];
    if (!m || !worldUnlocked(m.world)) return false;
    const list = missionsOf(m.world);
    const i = list.indexOf(m);
    return i === 0 || (i > 0 && completed(list[i - 1].id));
  }

  function nextMission(id) {
    const m = CQ.missions[id];
    const list = missionsOf(m.world);
    const next = list[list.indexOf(m) + 1];
    return next && missionUnlocked(next.id) ? next : null;
  }

  /* Called at the end of a mission. score is 0-100. Returns what changed. */
  function finish(mission, score, hintsUsed) {
    const s = st();
    const before = rank(s.xp).index;
    const rec = s.missions[mission.id] || { best: 0, bestXp: 0, plays: 0, hintsUsed: 0 };
    const earned = Math.round(mission.xp * score / 100);
    const gain = Math.max(0, earned - rec.bestXp); // replays only pay for improvement
    rec.best = Math.max(rec.best, score);
    rec.bestXp = Math.max(rec.bestXp, earned);
    rec.plays += 1;
    rec.hintsUsed = hintsUsed;
    s.missions[mission.id] = rec;
    s.xp += gain;

    const passedBoss = !!mission.boss && score >= PASS_MARK;
    if (passedBoss) s.bosses['w' + mission.world] = true;

    const ctx = { score, hintsUsed, boss: passedBoss ? mission.world : null };
    const newBadges = CQ.data.badges.filter(b => !s.badges.includes(b.id) && earnedBadge(b.rule, ctx));
    newBadges.forEach(b => s.badges.push(b.id));
    CQ.state.save();

    return { earned, gain, newBadges, passedBoss, rankUp: rank(s.xp).index > before ? rank(s.xp).current : null };
  }

  function earnedBadge(rule, ctx) {
    switch (rule.type) {
      case 'missions': return Object.keys(st().missions).length >= rule.count;
      case 'nohints': return ctx.hintsUsed === 0;
      case 'perfect': return ctx.score === 100;
      case 'boss': return !!st().bosses['w' + rule.world];
      default: return false;
    }
  }

  return { rank, spendXp, world, missionsOf, worldUnlocked, completed, doneCount, missionUnlocked, nextMission, finish, PASS_MARK };
})();
