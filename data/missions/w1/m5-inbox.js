/* World 1, Mission 5: The Inbox */
CQ.addMission({
  id: 'w1-m5',
  world: 1,
  code: 'M5',
  title: 'The Inbox',
  xp: 160,
  minutes: 10,
  briefing: {
    from: 'Ops Lead Sam',
    lines: [
      'Most attacks do not start with hacking a computer. They start with an email that tricks a person: [[phishing]].',
      'Staff forwarded six messages to the security inbox this morning. Some are real, some are traps.',
      'For each one: report it or mark it safe, then point to the exact clues. Inspect links before trusting them: never click to check.',
      'Every sender, link and company in these emails is fictional. This inbox is a [[simulation]].'
    ]
  },
  steps: [
    {
      type: 'phishing',
      title: 'Triage the inbox',
      intro: 'Check the sender address letter by letter, read where links really go, and watch for pressure, secrecy and unusual requests. A [[domain]] like halcyon-freight.example is the real company address.',
      emails: [
        {
          from: { name: 'IT Support', addr: 'it-support@ha1cyon-freight.example' },
          subject: 'URGENT: your password expires in 1 hour',
          body: [
            'Dear user,',
            'Your mailbox password expires in 1 hour.',
            'Click below to keep your password, or your account will be deleted.'
          ],
          link: { text: 'Keep my password', url: 'https://halcyon-freight.example.secure-login.example/reset' },
          verdict: 'phish',
          clues: ['sender', 'subject', 'b0', 'b1', 'b2', 'link'],
          need: 3,
          clueWhy: {
            sender: 'Look closely: "ha1cyon" uses the number 1 instead of the letter l. That is a [[lookalike-domain|lookalike domain]].',
            subject: '"URGENT" in capitals puts pressure on you before you even open the email.',
            b0: '"Dear user": your own IT team knows your name. Generic greetings are typical of mass phishing.',
            b1: 'A tight deadline ("1 hour") is pressure. Attackers want you to act before you think.',
            b2: 'A threat ("your account will be deleted") is more pressure. Real IT teams do not delete accounts like this.',
            link: 'The real address is secure-login.example. In a [[url|web address]], find the first single "/" after https://, then read the name before it from the right: the last two parts (secure-login.example) are the owner. halcyon-freight.example at the start is just a decoy.'
          },
          why: 'Classic password phishing: fake sender, pressure, and a link to a page that steals your password. Report it and never enter your password from an email link.'
        },
        {
          from: { name: 'Maria Lopez (HR)', addr: 'm.lopez@halcyon-freight.example' },
          subject: 'Team lunch on Friday',
          body: [
            'Hi team,',
            'We are booking a table for lunch on Friday at 12:30. Reply if you want to join.',
            'Maria'
          ],
          verdict: 'safe',
          clues: [],
          clueWhy: {},
          why: 'The sender uses the real company domain, it asks for nothing risky (no password, no payment, no attachment), and there is no pressure. If you were unsure, you could still check with Maria in person.'
        },
        {
          from: { name: 'ParcelPals Delivery', addr: 'notify@parcelpals-track.example' },
          subject: 'Your parcel is delayed: pay 1.99 customs fee',
          body: [
            'We tried to deliver your parcel today.',
            'Pay a 1.99 customs fee within 24 hours or your parcel will be returned.',
            'Thank you for choosing ParcelPals.'
          ],
          link: { text: 'Pay now', url: 'http://pp-fees.example/pay' },
          verdict: 'phish',
          clues: ['sender', 'subject', 'b1', 'link'],
          need: 2,
          clueWhy: {
            sender: 'parcelpals-track.example is not a delivery company Halcyon uses, and nobody at work was expecting a parcel from it.',
            subject: 'A fee in the subject line: pressure to pay before you think.',
            b1: 'A small payment with a 24-hour deadline is a common trick: the amount feels harmless, but the real goal is your card details.',
            link: 'The link goes to pp-fees.example, not to the delivery company, and it starts with http:// instead of https://, so the page would not even be encrypted.'
          },
          why: 'Fake delivery messages are among the most common phishing emails. If you expect a parcel, open the delivery company\'s website yourself instead of using the link.'
        },
        {
          from: { name: 'Daniel Mercer (CEO)', addr: 'daniel.mercer.ceo@freemail.example' },
          subject: 'Quick favour',
          body: [
            'Are you at your desk? I need you to buy 5 gift cards for a client today.',
            'Keep this between us, I am in meetings all day.',
            'Send me the card codes by email as soon as you have them.'
          ],
          verdict: 'phish',
          clues: ['sender', 'b0', 'b1', 'b2'],
          need: 3,
          clueWhy: {
            b2: 'Sending the codes by email hands the money to whoever controls this address, and it cannot be taken back.',
            sender: 'The CEO\'s name, but a free personal email address, not halcyon-freight.example. Anyone can type any name in the "From" name.',
            b0: 'Gift cards are a favourite of scammers: once the codes are sent, the money is gone and cannot be traced back.',
            b1: 'Secrecy ("keep this between us") stops you from checking with anyone. That is exactly what the attacker wants.'
          },
          why: 'This is [[ceo-fraud|CEO fraud]]: pretending to be a boss to get money. Always check unusual requests through another channel, like calling the person on a number you already know.'
        },
        {
          from: { name: 'IT Service Desk', addr: 'servicedesk@halcyon-freight.example' },
          subject: 'Planned maintenance on Saturday 22:00',
          body: [
            'The shipping system will be offline on Saturday from 22:00 to 23:00 for updates.',
            'You do not need to do anything.',
            'Questions? Call the service desk on extension 4400.'
          ],
          verdict: 'safe',
          clues: [],
          clueWhy: {},
          why: 'Real company domain, no link, no attachment, no request for passwords or money, and it points you to a contact you already know. Sender addresses can be faked, so the safest emails are the ones that ask you to do nothing risky.'
        },
        {
          from: { name: 'Nordline Supplies Billing', addr: 'billing@nordline-supplies.example' },
          subject: 'Invoice 4471 overdue',
          body: [
            'Please see the attached invoice for your overdue payment.',
            'To view it, click "Enable editing" and then "Enable content".',
            'Kind regards, Accounts team'
          ],
          attachment: 'Invoice_4471.xlsm',
          verdict: 'phish',
          clues: ['sender', 'subject', 'b1', 'attachment'],
          need: 2,
          clueWhy: {
            sender: 'Halcyon has never worked with "Nordline Supplies". An unknown sender asking for payment is suspicious.',
            subject: '"Overdue" creates pressure to pay or open the file quickly.',
            b1: 'Asking you to "Enable content" is asking you to run the [[macro|macros]] inside the file. That is how this kind of malware starts.',
            attachment: '.xlsm is an Excel file that can contain macros (remember Mission 1). An unexpected invoice with macros is a big red flag.'
          },
          why: 'An unexpected invoice from an unknown supplier, a macro file and "Enable content": a malware trap. Report it and do not open the attachment.'
        }
      ],
      hints: [
        'Read every sender address letter by letter, and inspect the link (hover or focus) to see its real address.',
        'Red flags: pressure or deadlines, threats, secrecy, gift cards or payments, unexpected attachments, and "enable content".'
      ]
    },
    {
      type: 'choice',
      title: 'After the click',
      intro: 'Even careful people click sometimes. What matters is what you do next. Phishing is a form of [[social-engineering|social engineering]]: tricking people instead of computers.',
      questions: [
        {
          q: 'Who really owns this address: https://halcyon-freight.example.secure-login.example/reset ?',
          options: [
            { text: 'secure-login.example', correct: true, why: 'Correct. Take the name before the first single "/" and read it from the right: the last two parts, secure-login.example, are the owner. Everything to the left is a subdomain the owner can name however they like.' },
            { text: 'halcyon-freight.example', why: 'No. That text is at the start to fool you. The real domain is at the end, just before the "/": secure-login.example.' },
            { text: 'Nobody, it is just a link', why: 'Every web address belongs to someone. Here it is secure-login.example, not Halcyon.' }
          ]
        },
        {
          q: 'A colleague clicked the "Keep my password" link and typed their password. What should they do first?',
          options: [
            { text: 'Change the password right away and report it to the security team immediately.', correct: true, why: 'Correct. Speed matters: a quick report lets the team block the attacker and check the account. Nobody gets in trouble for reporting.' },
            { text: 'Say nothing and hope nothing happens.', why: 'No. The attacker may already be using the password. Hiding it gives them time.' },
            { text: 'Reply to the email and ask them to delete the password.', why: 'No. Replying talks to the attacker and confirms your address is active.' }
          ]
        },
        {
          q: 'What is the best way to deal with a phishing email in your inbox?',
          options: [
            { text: 'Report it with the company\'s report button or to the security team, then delete it.', correct: true, why: 'Correct. Reports let the team warn others and block the sender for everyone.' },
            { text: 'Forward it to all colleagues as a warning.', why: 'No. That spreads the dangerous link and attachment. Let the security team send the warning.' },
            { text: 'Click "unsubscribe" at the bottom.', why: 'No. In a phishing email, "unsubscribe" is just another link the attacker controls.' }
          ]
        },
        {
          q: 'Which defense would have stopped the attacker even after the password was stolen?',
          options: [
            { text: 'Multi-factor authentication (MFA).', correct: true, why: 'Correct. With [[mfa|MFA]], a stolen password alone is not enough to log in. Remember the Password Lab.' },
            { text: 'A longer email signature.', why: 'No. Signatures do not protect accounts.' },
            { text: 'Turning off the spam filter.', why: 'No. The spam filter is another layer of defense. Keep it on.' }
          ]
        }
      ],
      hints: [
        'For web addresses: find the first single "/" after https://, then read leftwards. The last two parts before it are the owner.',
        'Report fast, change the password, never forward the trap. MFA protects you even when a password leaks.'
      ]
    }
  ],
  debrief: {
    defended: [
      'You caught 4 [[phishing]] emails, including a [[lookalike-domain|lookalike domain]] and [[ceo-fraud|CEO fraud]], without clicking anything.',
      'You let 2 real emails through, so normal work was not blocked.'
    ],
    learned: [
      'Check the sender address letter by letter. The display name can say anything.',
      'Inspect links before trusting them. The owner is the [[domain]]: the last parts of the name just before the first single "/".',
      'Red flags: pressure, threats, secrecy, gift cards or payments, unexpected attachments, "enable content".',
      'Defense: report fast, never forward the trap, verify unusual requests through another channel, and use MFA.'
    ]
  }
});
