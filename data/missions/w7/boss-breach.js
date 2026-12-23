/* World 7, Boss: Night of the Breach (full investigation in the SIEM) */
(() => {
  const ev = [], add = (time, o) => ev.push(Object.assign({ time }, o)), EVIL = '198.51.100.120';
  const staff = [['k.ito', 'WS-021', 81], ['l.meyer', 'WS-022', 82], ['tom', 'ADMIN-01', 71], ['m.lopez', 'WS-040', 40], ['j.okafor', 'WS-033', 83], ['s.ng', 'WS-025', 75]];
  staff.forEach(([u, h, n], i) => {
    add('07:' + (40 + i), { host: h, user: u, src: '10.20.0.' + n, action: 'login_ok' });
    add('07:' + (50 + i), { host: h, user: u, action: 'mail', sender: 'news@halcyon-freight.example', attachment: 'none' });
    for (let k = 0; k < 4; k++) add('08:' + String(i * 7 + k).padStart(2, '0'), { host: h, user: u, src: '10.20.0.' + n, action: 'connection', dst: '198.51.100.10', port: 443, bytes: 20000 + i * 1000 + k });
  });
  add('08:12', { host: 'WS-040', user: 'm.lopez', action: 'mail', sender: 'payroll@halcyon-freight-hr.example', attachment: 'bonus.xlsm' });
  add('08:14', { host: 'WS-040', user: 'm.lopez', action: 'process', process: 'EXCEL.EXE bonus.xlsm' });
  add('08:14', { host: 'WS-040', user: 'm.lopez', action: 'process', process: 'powershell -nop -enc SQBFAFgA' });
  add('08:15', { host: 'WS-040', user: 'm.lopez', src: '10.20.0.40', action: 'connection', dst: EVIL, port: 443, bytes: 4100 });
  add('08:31', { host: 'WS-040', user: 'm.lopez', action: 'process', process: 'rundll32 comsvcs.dll MiniDump lsass' });
  add('08:33', { host: 'WS-040', user: 'm.lopez', src: '10.20.0.40', action: 'connection', dst: EVIL, port: 443, bytes: 51200 });
  add('09:02', { host: 'FS01', user: 'tom', src: '10.20.0.40', action: 'login_ok' });
  add('09:05', { host: 'FS01', user: 'tom', action: 'user_created', target: 'svc-sync' });
  add('09:06', { host: 'FS01', user: 'tom', action: 'group_add', target: 'svc-sync', group: 'Domain Admins' });
  add('10:22', { host: 'FS01', user: 'svc-sync', src: '10.20.0.20', action: 'connection', dst: EVIL, port: 443, bytes: 1288490188 });
  add('10:40', { host: 'ADMIN-01', user: 'tom', src: '10.20.0.71', action: 'login_ok' });
  ev.sort((a, b) => a.time.localeCompare(b.time));
  CQ.addMission({
    id: 'w7-boss', world: 7, code: 'BOSS', boss: true, level: 'Hard', title: 'Night of the Breach', xp: 540, minutes: 75,
    briefing: { from: 'Ops Lead Sam', lines: [
      'The backup provider calls: 1.2 GB left our file server for an unknown address this morning.',
      'You lead the investigation. All sources are in the SIEM: mail, logins, processes, network, account changes.',
      'Rebuild the full chain, from the first click to the stolen data, and decide on the response.',
      'You need 70%. No "How to" boxes. The data is a [[simulation]]; the attack chain is a very common real one.'
    ] },
    steps: [
      { type: 'siem', title: 'Follow the chain', intro: 'Fields: host, user, src, action, sender, attachment, process, dst, port, bytes, target, group. Build each query step by step.', fields: ['host', 'user', 'src', 'action', 'sender', 'attachment', 'process', 'dst', 'port', 'bytes', 'target', 'group'], events: ev, questions: [
        { title: 'Patient zero', q: 'One mail came from outside our domain with an attachment. Who received it?', answer: 'm.lopez', needParts: ['action=mail'], why: 'm.lopez, 08:12, a lookalike domain and a macro file. The start of everything.', hints: ['Mails whose sender does NOT end with @halcyon-freight.example. != works with a star too.', '`action=mail sender!=*@halcyon-freight.example`'] },
        { title: 'The first command', q: 'On which host did a hidden (encoded) PowerShell command run?', answer: 'WS-040', needParts: ['action=process'], why: 'Two minutes after the mail, Excel started PowerShell. Your rule from Mission 2 would have fired here.', hints: ['Search processes with -enc inside, using stars.', '`action=process process=*-enc*`'] },
        { title: 'The attacker\'s server', q: 'Most connections go to the normal content server. Which outside address appears only rarely?', answer: EVIL, needParts: ['action=connection'], why: 'The command server of the attacker. Rare destinations hide among millions of normal connections, and rare is what you search for.', hints: ['Look at connections, then use rare on dst and keep the top row.', '`action=connection | rare dst | head 1`'] },
        { title: 'Moving sideways', q: 'The admin account tom logged in to FS01. From which address? (He normally uses 10.20.0.71.)', answer: '10.20.0.40', needParts: ['user=tom', 'host=FS01'], why: 'From the PC of m.lopez. At 08:31 the attacker dumped the memory of LSASS, where Windows keeps login data, and stole the credentials of tom. Admins must never log in on normal workstations.', hints: ['Three conditions: login_ok, user tom, host FS01.', '`action=login_ok user=tom host=FS01`'] },
        { title: 'A new master', q: 'Which account was created on FS01 and made Domain Admin?', answer: 'svc-sync', needParts: ['action=group_add'], why: 'A name that looks like a normal service account. Attackers choose boring names.', hints: ['Search for group_add.', '`action=group_add`'] },
        { title: 'How much?', q: 'How many bytes went to the attacker in the largest single transfer?', answer: '1288490188', needParts: ['dst=' + EVIL], why: '1.2 GB from the file server at 10:22. Now you know what, when and where, and you can tell the management and, if needed, the authorities and customers.', award: 'CQ{from_click_to_crown}', hints: ['Connections to the evil address, sorted by bytes, largest first, top row.', '`dst=' + EVIL + ' | sort -bytes | head 1`'] }
      ] },
      { type: 'sort', title: 'Respond', prompt: 'The [[incident-response|incident response]] process has phases. Put each action in its phase.', bins: [{ id: 'c', label: 'Contain: stop it now' }, { id: 'e', label: 'Eradicate: remove the attacker' }, { id: 'r', label: 'Recover: back to normal' }, { id: 'l', label: 'Lessons: never again' }], items: [
        { text: 'Isolate WS-040 and FS01 from the network', bin: 'c', why: 'First stop the bleeding.' }, { text: 'Block 198.51.100.120 at the firewall and DNS', bin: 'c', why: 'Cut the line to the attacker.' }, { text: 'Disable svc-sync and reset the password of tom', bin: 'e', why: 'Remove the access the attacker built.' }, { text: 'Reinstall WS-040 from a clean image', bin: 'e', why: 'An attacker with code on a machine may have left more.' }, { text: 'Restore files from a backup older than the breach', bin: 'r', why: 'Back to a known good state.' }, { text: 'Watch closely for 30 days for the same IOCs', bin: 'r', why: 'Attackers often try to come back.' }, { text: 'Block macros in files from the internet for all staff', bin: 'l', why: 'The door is closed for the next attacker.' }, { text: 'Separate admin accounts that never log in on normal PCs', bin: 'l', why: 'No admin credentials in the memory of a workstation.' }
      ], hints: ['Contain first, then remove, then restore, then improve.', 'Changes for the whole company belong to the lessons.'] }
    ],
    real: { guide: 'safe', text: 'Read the free incident handling guide of NIST (SP 800-61) and the Blue Team Labs or CyberDefenders challenges. Write a one page incident report for this case: summary, timeline, impact, response, lessons. That report is a strong portfolio piece.' },
    debrief: { defended: ['The full chain is known in minutes, from one mail to 1.2 GB, and every phase of the response has an owner.'], learned: ['Phishing, macro, PowerShell, credential theft, lateral movement, admin account, exfiltration: a very common chain.', 'The SIEM connects all sources in one place.', 'Contain, eradicate, recover, learn.', 'Admin credentials on workstations are a gift for attackers.'] }
  });
})();
