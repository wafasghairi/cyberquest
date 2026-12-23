/* World 7, Mission 3: The Timeline (forensics) */
(() => {
  const ev = [];
  const add = (time, host, user, action, detail) => ev.push({ time, host, user, action, detail });
  add('2026-03-26 07:58', 'WS-031', 'h.novak', 'login', 'console');
  add('2026-03-26 08:14', 'WS-031', 'h.novak', 'mail_open', 'from=hr@halcyon-freight-jobs.example subject=Salary review');
  add('2026-03-26 08:15', 'WS-031', 'h.novak', 'file_create', 'C:/Users/h.novak/Downloads/salary_review.docm');
  add('2026-03-26 08:15', 'WS-031', 'h.novak', 'process', 'WINWORD.EXE salary_review.docm');
  add('2026-03-26 08:16', 'WS-031', 'h.novak', 'process', 'powershell -enc JABjAD0A');
  add('2026-03-26 08:16', 'WS-031', 'h.novak', 'file_create', 'C:/Users/h.novak/AppData/Roaming/upd/svc.exe');
  add('2026-03-26 08:17', 'WS-031', 'h.novak', 'registry', 'Run key added: upd = C:/Users/h.novak/AppData/Roaming/upd/svc.exe');
  add('2026-03-26 08:18', 'WS-031', 'h.novak', 'network', 'dst=198.51.100.66 port=443');
  add('2026-03-26 09:30', 'WS-031', 'h.novak', 'process', 'svc.exe collect');
  add('2026-03-26 09:41', 'WS-031', 'h.novak', 'network', 'dst=198.51.100.66 port=443 bytes=212000000');
  add('2026-03-26 10:05', 'WS-031', 'h.novak', 'process', 'notepad.exe report.txt');
  add('2026-03-26 12:30', 'WS-031', 'h.novak', 'logout', 'console');
  CQ.addMission({
    id: 'w7-m3', world: 7, code: 'M3', level: 'Medium', title: 'The Timeline', xp: 340, minutes: 45,
    briefing: { from: 'Ops Lead Sam', lines: [
      'The workstation WS-031 of h.novak behaved strangely. Before anyone cleans it, we need to know exactly what happened.',
      '[[forensics|Digital forensics]] means: collect traces without changing them, then build a [[timeline]] that can stand in front of a judge.',
      'First the rules of evidence, then the events of that morning, collected from the machine.',
      'All traces are a [[simulation]].'
    ] },
    steps: [
      { type: 'choice', title: 'Rules of evidence', intro: 'You arrive at the desk. The PC is on.', questions: [
        { q: 'What do you do first?', options: [{ text: 'Pull the plug, so the malware stops.', why: 'Then everything in memory is lost: running programs, network connections, sometimes keys.' }, { text: 'Disconnect the network cable, leave it on, and collect memory and evidence.', correct: true, why: 'Correct. Isolate so it cannot spread or send data, keep it running to preserve memory.' }, { text: 'Log in and look around with Explorer.', why: 'Every click changes dates and traces.' }] },
        { q: 'You copy the disk. How do you prove later that the copy is exact?', options: [{ text: 'Compare the file sizes.', why: 'Equal size does not mean equal content.' }, { text: 'Calculate a hash of the original and of the copy, and write both down.', correct: true, why: 'Correct. The same SHA-256 proves the same content. And you work only on the copy.' }, { text: 'Open some files and check that they look the same.', why: 'Opening changes access dates, and it proves nothing.' }] },
        { q: 'Who touched the evidence, and when?', options: [{ text: 'Nobody needs to know that.', why: 'Without it, a court can refuse the evidence.' }, { text: 'A written chain of custody: every handover with time, name and reason.', correct: true, why: 'Correct. From the desk to the court, every step is documented.' }, { text: 'Only the name of the person who found it.', why: 'Every handover counts, not only the first.' }] }
      ], hints: ['Memory is lost when the power goes.', 'How do you prove two files are identical?'] },
      { type: 'logs', title: 'Read the morning', intro: 'Events from WS-031, collected from several sources and put in time order. The question is always: what was the first bad step, and what came after it?', source: 'WS-031-timeline.csv', filters: ['process', 'file_create', 'network', 'registry'], lines: ev.map(e => e.time + ' ' + e.host + ' ' + e.user + ' ' + e.action + ' ' + e.detail), puzzles: [
        { kind: 'pick', q: 'Select the first event that was part of the attack.', line: 1, wrongHint: 'Go back from the first strange program. What came just before?', why: 'The mail from a lookalike domain at 08:14. Everything later follows from it. In forensics this is called patient zero.' },
        { kind: 'pick', q: 'Select the event that makes sure the malware starts again after a reboot.', line: 6, wrongHint: 'Look for the registry.', why: 'A "Run" key in the registry: Windows starts this program at every login. Persistence, as on Linux with cron.' },
        { kind: 'type', q: 'To which address was data sent out?', answer: '198.51.100.66', wrongHint: 'Filter for network.', why: '212 MB at 09:41. Block this address everywhere and check all other PCs for it: it is an [[ioc|indicator of compromise]].' },
        { kind: 'type', q: 'What is the full path of the malicious program that was dropped on the disk?', answer: 'C:/Users/h.novak/AppData/Roaming/upd/svc.exe', wrongHint: 'Look at the file_create events.', why: 'The path and its hash are IOCs too. Search all other machines for them.' }
      ], hints: ['The chain: mail, document, macro, PowerShell, dropped file, autostart, connection, upload.', 'Filter for the action you need.'] }
    ],
    real: { guide: 'vm', text: 'The free tool Autopsy is used by investigators for disk forensics. Practise only with the official test images of training sites, never with disks of other people. TryHackMe and CyberDefenders have free forensics challenges.' },
    debrief: { defended: ['The complete story of WS-031 is documented: patient zero, persistence, the stolen data and four IOCs.'], learned: ['Isolate, preserve memory, copy, hash, work on the copy.', 'Chain of custody makes evidence usable.', 'A timeline from several sources tells the full story.', 'IOCs from one machine help you find others.'] }
  });
})();
