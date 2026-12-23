/* World 1, Boss mission: Monday Morning Incident */
CQ.addMission({
  id: 'w1-boss',
  world: 1,
  code: 'BOSS',
  boss: true,
  title: 'Monday Morning Incident',
  xp: 300,
  minutes: 18,
  briefing: {
    from: 'Ops Lead Sam',
    lines: [
      'Monday, 08:41. l.meyer from Accounts opened a "payslip" and nothing happened. That is never good news.',
      'This one is yours, recruit. Find the bad emails, decode the evidence, trace the attack in the logs, then lead the response.',
      'It uses everything from World 1. You need 70% to pass. If you miss, read the explanations and try again.',
      'As always, this is a [[simulation]]: fictional people, fictional files, no real malware.'
    ]
  },
  steps: [
    {
      type: 'phishing',
      title: 'Evidence 1: the mailbox',
      intro: 'These three emails reached l.meyer this morning. The real company domain is halcyon-freight.example. Decide which ones are traps.',
      emails: [
        {
          from: { name: 'Halcyon Payroll', addr: 'payroll@halcyon-freight-hr.example' },
          subject: 'Action needed today: payslip error',
          body: [
            'Dear employee,',
            'Your March salary will not be paid unless you confirm your details before 10:00.',
            'Open the attached payslip, or sign in below.'
          ],
          link: { text: 'Open payroll portal', url: 'https://halcyon-freight.example.payroll-check.example/login' },
          attachment: 'payslip_march.pdf',
          verdict: 'phish',
          clues: ['sender', 'subject', 'b0', 'b1', 'b2', 'link', 'attachment'],
          need: 4,
          clueWhy: {
            sender: 'halcyon-freight-hr.example is not halcyon-freight.example. Extra words make a [[lookalike-domain|lookalike domain]].',
            subject: '"Action needed today" is pressure before you even open the email.',
            b0: '"Dear employee": the real payroll team knows your name.',
            b1: 'A threat to your salary plus a deadline. Fear and hurry stop people from checking.',
            b2: 'It pushes you towards the two dangerous things in the email: the file and the link.',
            link: 'The owner of this address is payroll-check.example. The company name at the start is a decoy.',
            attachment: 'An attachment you did not expect. The mail app shows a .pdf name, but shown names can be misleading. You will check the real one next.'
          },
          why: 'This is the email that started the incident. l.meyer opened the attachment.'
        },
        {
          from: { name: 'IT Service Desk', addr: 'servicedesk@halcyon-freight.example' },
          subject: 'Printer on floor 2 is working again',
          body: [
            'Hello,',
            'The printer on floor 2 has been repaired. You can use it as normal.',
            'Questions? Call the service desk on extension 4400.'
          ],
          verdict: 'safe',
          clues: [],
          clueWhy: {},
          why: 'The real company domain, no link, no attachment and no request. Arriving on the same morning as an attack does not make an email bad.'
        },
        {
          from: { name: 'Tom Reed (IT)', addr: 't.reed@halcyon-frieght.example' },
          subject: 'Your mailbox',
          body: [
            'Hi, I am fixing a problem with your mailbox.',
            'Reply with your password so I can test it.',
            'You will also get a 6-digit code on your phone. Send me that too.'
          ],
          verdict: 'phish',
          clues: ['sender', 'b1', 'b2'],
          need: 3,
          clueWhy: {
            sender: 'Read it slowly: "frieght", not "freight". Two swapped letters make another lookalike domain.',
            b1: 'Real IT staff never need your password. Nobody should ask for it.',
            b2: 'That code is your [[mfa|MFA]] second proof. Sending it to someone gives away the very thing that protects you.'
          },
          why: 'No link and no file this time: just a polite request. Never share a password or an MFA code, whoever asks.'
        }
      ],
      hints: [
        'Compare every sender with halcyon-freight.example, letter by letter.',
        'Two of the three are phishing. The safe one asks you to do nothing.'
      ]
    },
    {
      type: 'decoder',
      title: 'Evidence 2: the hidden clues',
      intro: 'The [[mail-gateway|mail gateway]] keeps technical details that the mail app does not show. Decode them.',
      puzzles: [
        {
          kind: 'tool',
          q: 'The gateway stored the full attachment name in encoded form. What is the real file name?',
          code: 'cGF5c2xpcF9tYXJjaC5wZGYuZXhl',
          answer: 'payslip_march.pdf.exe',
          wrongHint: 'Try each decoding, then type the complete readable name, including everything after the last dot.',
          why: 'Base64 gives payslip_march.pdf.exe. The last extension is .exe, so the "payslip" is a program.'
        },
        {
          kind: 'type',
          q: 'The gateway counts how many staff received this email in one byte. How many is that?',
          code: '00010011',
          answer: '19',
          wrongHint: 'Add the values of the switches that are 1. From the right they are worth 1, 2, 4, 8, 16.',
          why: '16 + 2 + 1 = 19. So l.meyer is not alone: 18 other people have the same trap in their inbox.'
        },
        {
          kind: 'tool',
          q: 'The security team found this text inside the program, without running it. Which IP address does it mention?',
          code: '73 65 6e 64 20 74 6f 20 32 30 33 2e 30 2e 31 31 33 2e 35 30',
          answer: '203.0.113.50',
          accept: ['send to 203.0.113.50'],
          wrongHint: 'Pairs of 0-9 and a-f: which encoding is that? Type the address from the decoded text.',
          why: 'Hex gives "send to 203.0.113.50". The program is built to send data to that address. Look for it in the logs.'
        }
      ],
      hints: [
        'Mixed upper and lower case letters point to Base64. Pairs using only 0-9 and a-f point to hex.',
        'For the byte 00010011, the switches that are on are worth 16, 2 and 1.'
      ]
    },
    {
      type: 'logs',
      title: 'Evidence 3: the logs',
      intro: 'This file joins several [[log|logs]]. The word after the time is the source: AUTH = logins, MAIL = email, PROC = programs starting, AV = antivirus, NET = network, FILE = shared files. The office address is 198.51.100.20.',
      source: 'monday-incident.log',
      filters: ['l.meyer', 'hf-ws-022', '203.0.113.50', 'AUTH', 'NET'],
      lines: [
        '2026-03-16 08:02:11 AUTH LOGIN_OK user=k.ito src=198.51.100.20 mfa=app',
        '2026-03-16 08:05:40 AUTH LOGIN_OK user=l.meyer src=198.51.100.20 mfa=none',
        '2026-03-16 08:11:02 MAIL DELIVERED to=l.meyer from=payroll@halcyon-freight-hr.example attachment=yes',
        '2026-03-16 08:12:30 MAIL DELIVERED to=l.meyer from=servicedesk@halcyon-freight.example attachment=no',
        '2026-03-16 08:15:00 FILE BACKUP share=accounts status=ok',
        '2026-03-16 08:19:47 PROC START host=hf-ws-022 user=l.meyer file=payslip_march.pdf.exe',
        '2026-03-16 08:20:03 AV WARNING host=hf-ws-022 file=payslip_march.pdf.exe blocked=no reason=old_definitions',
        '2026-03-16 08:21:15 NET CONNECT host=hf-ws-022 dst=203.0.113.50',
        '2026-03-16 08:24:38 AUTH LOGIN_FAIL user=k.ito src=198.51.100.20',
        '2026-03-16 08:24:52 AUTH LOGIN_OK user=k.ito src=198.51.100.20 mfa=app',
        '2026-03-16 08:31:09 AUTH LOGIN_OK user=l.meyer src=203.0.113.50 mfa=none',
        '2026-03-16 08:33:44 FILE READ share=accounts file=customers_2026.zip user=l.meyer src=203.0.113.50',
        '2026-03-16 08:35:20 NET UPLOAD file=customers_2026.zip size=2.6GB dst=203.0.113.50',
        '2026-03-16 08:40:27 MAIL TICKET from=l.meyer text="payslip file did nothing"'
      ],
      puzzles: [
        {
          kind: 'pick',
          q: 'Select the line where the malicious program started.',
          line: 5,
          wrongHint: 'Programs starting are logged by PROC. The antivirus line comes after the start.',
          why: 'Line 6: the fake payslip started at 08:19:47. To l.meyer it looked as if nothing happened.'
        },
        {
          kind: 'type',
          q: 'Which computer (host) was infected and must be isolated?',
          answer: 'hf-ws-022',
          accept: ['host=hf-ws-022', 'ws-022'],
          wrongHint: 'Read the PROC line: the computer name comes after host=.',
          why: 'hf-ws-022. The antivirus noticed the file 16 seconds later but did not block it, because its definitions were old.'
        },
        {
          kind: 'pick',
          q: 'Select the line where the attacker logged in as l.meyer.',
          line: 10,
          wrongHint: 'l.meyer has two successful logins. Compare the src= address of each with the office address.',
          why: 'Line 11: l.meyer\'s account, but from 203.0.113.50, the address hidden in the program. With mfa=none, a stolen password was enough.'
        },
        {
          kind: 'pick',
          q: 'Select the line that proves data left the company.',
          line: 12,
          wrongHint: 'Reading a file is not the same as sending it out. Look for the network event with a size.',
          why: 'Line 13: 2.6 GB of customer data uploaded to the attacker. This is [[exfiltration|data exfiltration]].'
        }
      ],
      hints: [
        'Filter for 203.0.113.50 to see everything the attacker\'s address touched.',
        'The order is: program starts, connects out, attacker logs in, reads a file, uploads it.'
      ]
    },
    {
      type: 'choice',
      title: 'Explain it to the boss',
      intro: 'The company director wants clear answers before the 09:00 meeting.',
      questions: [
        {
          q: '"It said PDF. How could a PDF be a program?"',
          options: [
            { text: 'The real name ended in .exe, and only the last extension counts.', correct: true, why: 'Correct. Showing file extensions helps people see the real ending.' },
            { text: 'PDF files always run as programs when they are opened.', why: 'No. PDF is a document format. This file was never a PDF: it ended in .exe.' },
            { text: 'Base64 turned the PDF into a program on the way.', why: 'No. Base64 only changes how text is written. The file was a program from the start.' }
          ]
        },
        {
          q: '"A copy of our customer list was taken. Which part of the CIA triad was broken?"',
          options: [
            { text: 'Integrity: the information was changed by someone else.', why: 'Not quite. The logs show the file being read and uploaded, not changed.' },
            { text: 'Confidentiality: people who should not see it now have it.', correct: true, why: 'Correct. The list still exists and is unchanged, but it is no longer private.' },
            { text: 'Availability: staff can no longer open the customer list.', why: 'Not quite. The file is still there and works. The problem is who else has it.' }
          ]
        },
        {
          q: '"Which single defense would have stopped the 08:31 login?"',
          options: [
            { text: 'A longer password for l.meyer, with more symbols in it.', why: 'No. The password was stolen, not guessed. A long stolen password works just as well.' },
            { text: 'Encoding l.meyer\'s password in Base64 on the server.', why: 'No. Encoding protects nothing, and the attacker already had the password.' },
            { text: 'MFA: a second proof that the attacker did not have.', correct: true, why: 'Correct. k.ito\'s logins show mfa=app. With the same protection, the stolen password alone would have failed.' }
          ]
        },
        {
          q: '"What should l.meyer use as a new password?"',
          options: [
            { text: 'Payroll2026! because it has a capital, numbers and a symbol.', why: 'No. Word + year + "!" is a common pattern that guessing tools try early.' },
            { text: 'The old password with one extra number at the end.', why: 'No. The attacker knows the old one, and small changes are the first thing to try.' },
            { text: 'A new random passphrase, kept in a password manager.', correct: true, why: 'Correct. Long, random, never used before, and nobody has to memorise it.' }
          ]
        }
      ],
      hints: [
        'Copied = Confidentiality. Changed = Integrity. Not working = Availability.',
        'The attacker already had the right password. What else could a login ask for?'
      ]
    },
    {
      type: 'sort',
      title: 'Lead the response',
      prompt: 'First comes [[containment]]: stop the damage from spreading. Then strengthen defenses so it cannot happen the same way again. Some actions make things worse. Sort them all.',
      bins: [
        { id: 'now', label: 'Now: contain it' },
        { id: 'next', label: 'Next: strengthen' },
        { id: 'never', label: 'Never do this' }
      ],
      items: [
        { text: 'Disconnect hf-ws-022 from the network', bin: 'now', why: 'It stops the program from sending more data or spreading, and keeps the computer available for investigation.' },
        { text: 'Disable l.meyer\'s account and reset its password', bin: 'now', why: 'The attacker is using this account. Close that door first.' },
        { text: 'Block 203.0.113.50', bin: 'now', why: 'It cuts the connection to the address receiving the stolen data.' },
        { text: 'Warn the other 18 people and remove the email', bin: 'now', why: 'Any of them could open the same file in the next minute.' },
        { text: 'Turn on MFA for every account', bin: 'next', why: 'It takes planning, and it stops the next stolen password from being enough.' },
        { text: 'Make antivirus updates automatic on all computers', bin: 'next', why: 'Old definitions let the file run. Automatic updates close that gap for good.' },
        { text: 'Teach staff to spot and report phishing', bin: 'next', why: 'Training takes time, and quick reports make every future attack easier to stop.' },
        { text: 'Delete the logs to clean up', bin: 'never', why: 'The logs are the evidence. Keep them, and save a protected copy.' },
        { text: 'Open the file again to see what it does', bin: 'never', why: 'That runs the malware a second time. Specialists study such files on isolated machines.' },
        { text: 'Keep quiet about the stolen customer data', bin: 'never', why: 'Report it to the people in charge straight away. Customers may need to be warned, and laws often require a company to report it.' }
      ],
      hints: [
        'Ask: does it stop the damage this minute (now), or prevent the next attack (next)?',
        'Four actions are "now", three are "next" and three are "never".'
      ]
    }
  ],
  debrief: {
    defended: [
      'You found how the attack started, which computer and account were used, and where the data went.',
      'You contained it: computer isolated, account closed, address blocked, 18 other people warned.',
      'You stayed honest about the part that could not be undone: customer data was taken, so it must be reported.'
    ],
    learned: [
      'One attack leaves clues everywhere: email, file names, logs. Joining them tells the whole story.',
      'Attackers chain small gaps: a hidden extension, old antivirus definitions and an account without [[mfa|MFA]].',
      'Response order: [[containment|contain]], keep the evidence, report, then strengthen.',
      'l.meyer reported it within 21 minutes. Fast reports matter more than blame.'
    ]
  }
});
