/* World 7, Mission 1: First Shift in the SOC */
(() => {
  const ev = [], add = (time, o) => ev.push(Object.assign({ time }, o));
  const staff = ['k.ito', 'l.meyer', 'tom', 'j.okafor', 's.ng', 'm.lopez', 'lea'];
  for (let i = 0; i < 40; i++) add('08:' + String(i).padStart(2, '0'), { host: 'WS-0' + (20 + i % 7), user: staff[i % 7], src: '10.20.0.' + (70 + i % 7), action: 'login_ok' });
  for (let i = 0; i < 9; i++) add('08:1' + i, { host: 'WS-02' + (i % 3), user: staff[i % 3], src: '10.20.0.' + (70 + i % 3), action: 'login_fail' });
  for (let i = 0; i < 23; i++) add('09:' + String(10 + i).padStart(2, '0'), { host: 'hf-edge-01', user: ['root', 'admin', 'test'][i % 3], src: '203.0.113.' + (i % 2 ? 88 : 140), action: 'login_fail' });
  add('09:40', { host: 'hf-edge-01', user: 'deploy', src: '203.0.113.140', action: 'login_ok' });
  add('10:02', { host: 'WS-025', user: 's.ng', src: '10.20.0.75', action: 'process', process: 'invoice.pdf.exe' });
  add('10:03', { host: 'WS-025', user: 's.ng', src: '10.20.0.75', action: 'connection', dst: '203.0.113.199', port: 443 });
  CQ.addMission({
    id: 'w7-m1', world: 7, code: 'M1', level: 'Guided', title: 'First Shift in the SOC', xp: 320, minutes: 45,
    briefing: { from: 'Ops Lead Sam', lines: [
      'Welcome to the [[soc|Security Operations Centre]]. Here people watch the whole company, day and night.',
      'All logs flow into one system, the [[siem|SIEM]]. You search it like a database, but faster.',
      'Today you learn the basic searches, and the most important skill of the job: telling real alarms from noise.',
      'The events are a [[simulation]]. The way of searching is the same in Splunk, Elastic and Microsoft Sentinel.'
    ] },
    steps: [
      { type: 'siem', title: 'Your first searches', intro: 'Each event has a time, a host, a user, a source address (src) and an action. Some have a process or a destination (dst).', fields: ['host', 'user', 'src', 'action', 'process', 'dst', 'port'], events: ev, questions: [
        { title: 'Find one kind', q: 'How many failed logins (action=login_fail) are there in total?', learn: 'Type `field=value` to keep only matching events. The number of rows is shown above the table.', count: 32, needParts: ['action=login_fail'], why: '32 failed logins today. A number alone says little: where do they come from?', hints: ['Search for action=login_fail.', '`action=login_fail`'] },
        { title: 'Count by source', q: 'Which source address has the most failed logins?', learn: 'A pipe `|` sends results to the next step. `| stats count by src` counts per address, `| sort -count` puts the biggest on top, `| head 1` keeps only the first row.', answer: '203.0.113.140', needParts: ['action=login_fail', 'stats count by src'], why: 'An address from outside, on the server that faces the internet. This is the same pattern you found by hand in World 3, now in seconds.', hints: ['Filter, then count by src, sort descending, keep the top row.', '`action=login_fail | stats count by src | sort -count | head 1`'] },
        { title: 'Did it work?', q: 'Did any address from outside (203.0.113.*) log in SUCCESSFULLY? Which user did it log in as?', learn: 'A star in a value matches anything: `src=203.0.113.*`. You can combine several conditions with spaces: all of them must match.', answer: 'deploy', needParts: ['src=203.0.113.*', 'action=login_ok'], why: 'deploy, from the address that guessed before. Noise turned into an incident. This one goes to the top of the queue.', hints: ['Two conditions: the src pattern and action=login_ok.', '`src=203.0.113.* action=login_ok`'] },
        { title: 'Rare is interesting', q: 'One workstation started a program that no other machine started. What is the name of that process?', learn: '`| rare FIELD` shows the least common values first. In a company, things that happen once are often more interesting than things that happen a thousand times.', answer: 'invoice.pdf.exe', needParts: ['action=process'], within: 1, why: 'A program that pretends to be a PDF, and one minute later a connection to the outside. You know this story from World 1. In the SOC you see it in real time.', award: 'CQ{noise_and_signal}', hints: ['Filter for action=process, then look at the process field.', '`action=process | rare process`'] }
      ] },
      { type: 'sort', title: 'Triage', prompt: 'Every alert is either a [[true-positive|true positive]] (a real attack) or a [[false-positive|false positive]] (a false alarm). Getting this right fast is the job of a SOC analyst. Sort these alerts.', bins: [{ id: 'tp', label: 'Real: escalate it' }, { id: 'fp', label: 'False alarm: close it with a note' }], items: [
        { text: '3 failed logins of k.ito at 8:01, then a success from her usual PC', bin: 'fp', why: 'A human who mistyped the password on Monday morning.' }, { text: '23 failures from abroad, then a success for deploy', bin: 'tp', why: 'Guessing that worked. Escalate now.' }, { text: 'Antivirus alert: the IT team runs its weekly scan tool', bin: 'fp', why: 'Known and planned. Still: a note, and better, a rule that knows this tool.' }, { text: 'A PC opens invoice.pdf.exe and connects to an unknown address', bin: 'tp', why: 'Classic malware start.' }, { text: 'Large upload at 3:00 from the backup server to the backup provider', bin: 'fp', why: 'The nightly backup, to the known address. Check that it is really the known address.' }, { text: 'An account of someone who left last month logs in at night', bin: 'tp', why: 'You found such a ghost in World 4. Escalate.' }
      ], hints: ['Ask: is there a normal explanation that fits all the facts?', 'Guessing followed by success, unknown programs, and accounts of former staff are real.'] }
    ],
    real: { guide: 'safe', text: 'Splunk and Elastic offer free training material and trial versions. TryHackMe has SOC rooms where you work with a real SIEM in the browser. Look for the "SOC Level 1" path and check what is free.' },
    debrief: { defended: ['On your first shift you caught a hacked account and a malware start among hundreds of normal events.'], learned: ['Filter, count, sort, keep the top: four steps answer most questions.', 'Rare events are often more interesting than frequent ones.', 'Triage: real or false, fast and with a written reason.', 'One false alarm is fine. Thousands make people blind: tune your rules.'] }
  });
})();
