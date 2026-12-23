/* World 1, Mission 6: First Look at Logs */
CQ.addMission({
  id: 'w1-m6',
  world: 1,
  code: 'M6',
  title: 'First Look at Logs',
  xp: 170,
  minutes: 12,
  briefing: {
    from: 'Ops Lead Sam',
    lines: [
      'Remember Door B2? The display said LOCK, then OPEN, in the middle of the night. Time to find out who opened it.',
      'Computers keep a diary of what happens: a [[log]]. Each line has a [[timestamp]] and an event.',
      'You get two logs: the door controller and the door-management portal. Filter them, find the key lines, and build the story.',
      'The door, the portal, the accounts and the addresses are all part of the training [[simulation]].'
    ]
  },
  steps: [
    {
      type: 'logs',
      title: 'The door controller log',
      intro: 'Read a line from left to right: date and time, device, event, details. Use the filter to show only the lines you care about; the counter tells you how many match.',
      source: 'door-b2.log',
      filters: ['BADGE_FAIL', 'LOCKOUT', 'UNLOCK', 'HEARTBEAT'],
      lines: [
        '2026-03-13 18:02:11 DOOR-B2 BADGE_OK badge=1182 user=k.ito',
        '2026-03-13 18:40:57 DOOR-B2 BADGE_OK badge=1046 user=r.alvarez',
        '2026-03-13 22:00:00 DOOR-B2 SCHEDULE door=locked mode=night',
        '2026-03-14 00:00:00 DOOR-B2 HEARTBEAT status=ok',
        '2026-03-14 01:00:00 DOOR-B2 HEARTBEAT status=ok',
        '2026-03-14 02:00:00 DOOR-B2 HEARTBEAT status=ok',
        '2026-03-14 02:52:10 DOOR-B2 BADGE_FAIL badge=9930 reason=unknown_badge',
        '2026-03-14 02:52:41 DOOR-B2 BADGE_FAIL badge=9930 reason=unknown_badge',
        '2026-03-14 02:53:05 DOOR-B2 BADGE_FAIL badge=9931 reason=unknown_badge',
        '2026-03-14 02:54:30 DOOR-B2 BADGE_FAIL badge=9932 reason=unknown_badge',
        '2026-03-14 02:55:02 DOOR-B2 BADGE_FAIL badge=9933 reason=unknown_badge',
        '2026-03-14 02:56:47 DOOR-B2 BADGE_FAIL badge=9934 reason=unknown_badge',
        '2026-03-14 02:58:13 DOOR-B2 BADGE_FAIL badge=9935 reason=unknown_badge',
        '2026-03-14 02:59:20 DOOR-B2 BADGE_FAIL badge=9936 reason=unknown_badge',
        '2026-03-14 03:00:00 DOOR-B2 HEARTBEAT status=ok',
        '2026-03-14 03:00:58 DOOR-B2 BADGE_FAIL badge=9937 reason=unknown_badge',
        '2026-03-14 03:01:44 DOOR-B2 BADGE_FAIL badge=9938 reason=unknown_badge',
        '2026-03-14 03:01:45 DOOR-B2 LOCKOUT reason=too_many_failures display=LOCK',
        '2026-03-14 04:00:00 DOOR-B2 HEARTBEAT status=ok',
        '2026-03-14 04:02:10 DOOR-B2 REMOTE_UNLOCK by=b.ward via=doors-portal display=OPEN',
        '2026-03-14 04:02:12 DOOR-B2 DOOR_OPEN',
        '2026-03-14 04:09:36 DOOR-B2 DOOR_CLOSED',
        '2026-03-14 05:00:00 DOOR-B2 HEARTBEAT status=ok'
      ],
      puzzles: [
        {
          kind: 'type',
          q: 'How many failed badge swipes (BADGE_FAIL) are in the log?',
          answer: '10',
          wrongHint: 'Type BADGE_FAIL in the filter and read the counter. A shorter word like FAIL also matches the LOCKOUT line ("too_many_failures").',
          why: '10 failed swipes between 02:52 and 03:01, with 9 different unknown badge numbers: someone was trying fake or cloned badges. Same count as the binary log in Mission 2.'
        },
        {
          kind: 'pick',
          q: 'Select the line where the door protected itself after the failures.',
          line: 17,
          wrongHint: 'Look right after the last BADGE_FAIL. The display word you decoded in Mission 2 was LOCK.',
          why: 'Line 18: LOCKOUT after too many failures. An [[account-lockout|automatic lockout]] like this is a defense: it stops endless guessing.'
        },
        {
          kind: 'pick',
          q: 'The door opened later. Select the line that shows HOW it was unlocked.',
          line: 19,
          wrongHint: 'Filter for UNLOCK. Pick the unlock event itself, not the DOOR_OPEN that follows it.',
          why: 'Line 20: REMOTE_UNLOCK through the door portal, 2 seconds before the door opened. Nobody beat the lock with a badge: someone unlocked it from a computer.'
        },
        {
          kind: 'type',
          q: 'Which account sent the remote unlock?',
          answer: 'b.ward',
          accept: ['by=b.ward', 'bward'],
          wrongHint: 'Read the REMOTE_UNLOCK line: the account name comes after "by=".',
          why: 'b.ward, an admin account for the door portal. But HR says b.ward has been on holiday since 13 March. Next: the portal log.'
        }
      ],
      hints: [
        'Click a quick filter (like BADGE_FAIL), read the counter, then clear the filter to see everything again.',
        'Events happen in order: failures, then the lockout, then about an hour later an unlock.'
      ]
    },
    {
      type: 'logs',
      title: 'The door-portal log',
      intro: 'This log records logins to the door-management portal. The office network always shows up as [[ip-address|IP address]] 198.51.100.20. b.ward logged out on 13 March before going on holiday.',
      source: 'doors-portal-auth.log',
      filters: ['b.ward', 'LOGIN_FAIL', 'LOGIN_OK', '203.0.113.77', '04:02'],
      lines: [
        '2026-03-10 09:14:02 AUTH LOGIN_OK user=b.ward src=198.51.100.20 mfa=none',
        '2026-03-11 09:02:45 AUTH LOGIN_OK user=b.ward src=198.51.100.20 mfa=none',
        '2026-03-12 08:58:31 AUTH LOGIN_OK user=m.lopez src=198.51.100.20 mfa=app',
        '2026-03-13 17:30:12 AUTH LOGOUT user=b.ward src=198.51.100.20',
        '2026-03-14 03:44:09 AUTH LOGIN_FAIL user=admin src=203.0.113.77',
        '2026-03-14 03:44:31 AUTH LOGIN_FAIL user=administrator src=203.0.113.77',
        '2026-03-14 03:46:02 AUTH LOGIN_FAIL user=b.ward src=203.0.113.77',
        '2026-03-14 03:47:15 AUTH LOGIN_FAIL user=b.ward src=203.0.113.77',
        '2026-03-14 03:49:40 AUTH LOGIN_FAIL user=b.ward src=203.0.113.77',
        '2026-03-14 03:51:03 AUTH LOGIN_FAIL user=b.ward src=203.0.113.77',
        '2026-03-14 03:53:27 AUTH LOGIN_FAIL user=b.ward src=203.0.113.77',
        '2026-03-14 03:55:50 AUTH LOGIN_FAIL user=b.ward src=203.0.113.77',
        '2026-03-14 03:58:19 AUTH LOGIN_OK user=b.ward src=203.0.113.77 mfa=none',
        '2026-03-14 04:02:08 AUTH ACTION door_unlock door=B2 user=b.ward src=203.0.113.77',
        '2026-03-14 04:15:44 AUTH LOGOUT user=b.ward src=203.0.113.77'
      ],
      puzzles: [
        {
          kind: 'type',
          q: 'Which IP address does NOT belong to the office?',
          answer: '203.0.113.77',
          wrongHint: 'Every line has src=... The office is 198.51.100.20. Look for the other one.',
          why: '203.0.113.77 appears only on the night of 14 March. A new address at 3 a.m. for an account whose owner is on holiday is a strong warning sign.'
        },
        {
          kind: 'type',
          q: 'How many failed logins for b.ward came before the successful one?',
          answer: '6',
          wrongHint: 'Filter for "LOGIN_FAIL user=b.ward". The first two failures tried other names (admin, administrator): do not count them.',
          why: '6 failed guesses for b.ward in about 10 minutes, after trying "admin" and "administrator" first. This is online password guessing, a [[brute-force|brute-force attack]], and the portal never locked the account.'
        },
        {
          kind: 'pick',
          q: 'Select the line where the attacker got in.',
          line: 12,
          wrongHint: 'Filter for LOGIN_OK. Only one success comes from 203.0.113.77.',
          why: 'Line 13: LOGIN_OK from 203.0.113.77 with mfa=none. The guessed password was enough, because the account had no second factor.'
        },
        {
          kind: 'pick',
          q: 'The door log showed REMOTE_UNLOCK at 04:02:10. Select the line in THIS log that matches it.',
          line: 13,
          wrongHint: 'Filter for 04:02 and find the door action.',
          why: 'Line 14: door_unlock at 04:02:08, two seconds before the door log\'s 04:02:10. Matching [[timestamp|timestamps]] across two logs lets you join them into one [[timeline]].'
        }
      ],
      hints: [
        'Click the b.ward quick filter, then look at the src= part of each line.',
        'Combine words in the filter, like "LOGIN_FAIL user=b.ward", to count exactly what you need.'
      ]
    },
    {
      type: 'choice',
      title: 'Close the case',
      intro: 'You have the evidence. Now explain it and respond, like a real [[incident]] report.',
      questions: [
        {
          q: 'Which timeline is right?',
          options: [
            { text: '02:52 fake badges tried → 03:01 door lockout → 03:44 password guessing on the portal → 03:58 login as b.ward without MFA → 04:02 remote unlock.', correct: true, why: 'Correct. When the badge attempt failed, the attacker switched to the portal, guessed b.ward\'s password and unlocked the door remotely.' },
            { text: 'b.ward came back early from holiday and opened the door from the office.', why: 'No. The login came from 203.0.113.77, not the office address, after 6 failed guesses at 3 a.m.' },
            { text: 'The door had a fault and opened by itself.', why: 'No. The door log shows a REMOTE_UNLOCK by a named account, and the portal log shows the same action.' }
          ]
        },
        {
          q: 'The successful login says mfa=none. What does that tell you?',
          options: [
            { text: 'The account had no second factor, so a guessed password was enough to get in.', correct: true, why: 'Correct. With [[mfa|MFA]], the attacker would also have needed b.ward\'s phone. m.lopez\'s login shows mfa=app: it is possible on this portal.' },
            { text: 'The attacker turned MFA off.', why: 'No. Earlier lines show b.ward\'s normal logins also had mfa=none: it was never turned on.' },
            { text: 'Nothing: mfa is not important.', why: 'No. It is the missing defense that let the attack succeed.' }
          ]
        },
        {
          q: 'What should the team do first?',
          options: [
            { text: 'Disable b.ward\'s account and reset its password, block 203.0.113.77, check the warehouse and cameras, and report the incident.', correct: true, why: 'Correct. Stop the access, block the source, check the physical damage, and record it so it is handled properly.' },
            { text: 'Delete the logs so the attacker cannot read them.', why: 'No. The logs are your evidence. Deleting them helps the attacker, not you.' },
            { text: 'Wait until b.ward is back from holiday and ask them.', why: 'No. The attacker may still have access. Act now and contact b.ward through a known channel.' }
          ]
        },
        {
          q: 'Why should logs be copied to a separate, protected server?',
          options: [
            { text: 'An attacker who gets in may delete or change logs to hide. A protected copy keeps the evidence safe.', correct: true, why: 'Correct. Security teams send logs to a central place attackers cannot easily reach, and keep clocks in sync so timestamps line up.' },
            { text: 'To save space on the door controller.', why: 'Saving space is a side effect, not the security reason. The point is keeping evidence safe from attackers.' },
            { text: 'There is no reason: logs are never useful.', why: 'No. You just solved a break-in with them.' }
          ]
        }
      ],
      hints: [
        'Line up the times from both logs in order, from 02:52 to 04:02.',
        'First stop the access and protect the evidence, then investigate.'
      ]
    }
  ],
  debrief: {
    defended: [
      'You traced the night-time opening of Door B2 to a hijacked b.ward account, using two [[log|logs]].',
      'You found the missing defenses: no [[mfa|MFA]] and no [[account-lockout|lockout]] on the portal, and recommended the response.'
    ],
    learned: [
      'A [[log]] line = [[timestamp]] + device + event + details. Filters turn hundreds of lines into the few that matter.',
      'Be precise with filters: "FAIL" and "BADGE_FAIL" can give different counts.',
      'Join logs by their timestamps to build a [[timeline]] of the [[incident]].',
      'Defense: MFA, lockout after failed logins, alerts on new [[ip-address|IP addresses]], and protected copies of logs.'
    ]
  }
});
