/* World 1, Mission 2: Bits & Bytes */
CQ.addMission({
  id: 'w1-m2',
  world: 1,
  code: 'M2',
  title: 'Bits & Bytes',
  xp: 120,
  minutes: 8,
  briefing: {
    from: 'Ops Lead Sam',
    lines: [
      'Every file, photo and password is stored as [[bit|bits]]: tiny switches that are either 0 or 1.',
      'Eight bits make one [[byte]]. Today you learn to read them, like a computer does.',
      'The warehouse door controllers log their data in [[binary]], and monitoring has flagged a very large file transfer. You will need both skills.',
      'Reminder: the door controllers and the transfer are part of the training [[simulation]].'
    ]
  },
  steps: [
    {
      type: 'decoder',
      title: 'Flip the switches',
      intro: 'One byte = 8 switches. Each switch is worth double the one on its right: 1, 2, 4, 8, 16, 32, 64, 128. Turn switches on (1) until they add up to the target.',
      puzzles: [
        { kind: 'bits', q: 'Make the number 5.', target: 5, why: '5 = 4 + 1, so the byte is 00000101.' },
        { kind: 'bits', q: 'Make the number 42.', target: 42, why: '42 = 32 + 8 + 2, so the byte is 00101010.' },
        { kind: 'bits', q: 'Make the biggest number one byte can hold.', target: 255, why: 'All eight switches on: 128+64+32+16+8+4+2+1 = 255. So one byte can store 256 different values, from 0 to 255.' }
      ],
      hints: [
        'Start from the left. Is the target at least 128? If yes, turn that switch on and subtract 128. Then check 64, and so on.',
        '42: 32 fits (10 left), 16 does not, 8 fits (2 left), 4 does not, 2 fits (0 left).'
      ]
    },
    {
      type: 'decoder',
      title: 'Read the door log',
      intro: 'The door controller in Warehouse B writes numbers in binary. Read them back as normal numbers.',
      puzzles: [
        {
          kind: 'type',
          q: 'Failed badge swipes at Door B2 last night:',
          code: '00001010',
          answer: '10',
          wrongHint: 'Add the values of the switches that are 1. From the right they are worth 1, 2, 4, 8, 16...',
          why: '00001010 = 8 + 2 = 10 failed swipes. That is unusual for one night: worth checking who tried.'
        },
        {
          kind: 'type',
          q: 'Hour of the last failed swipe (24-hour clock):',
          code: '00000011',
          answer: '3',
          accept: ['03'],
          wrongHint: 'Only the two switches on the right are on. They are worth 2 and 1.',
          why: '00000011 = 2 + 1 = 3, so 03:00 at night, when the warehouse is closed. Strange times are a classic warning sign.'
        }
      ],
      hints: [
        'Write the values above each digit: 128 64 32 16 8 4 2 1. Add the ones above a 1.',
        '00001010: the 1s sit under 8 and 2.'
      ]
    },
    {
      type: 'decoder',
      title: 'Decode the display',
      intro: 'Text is stored as numbers too. A standard called [[ascii|ASCII]] gives every letter a number, and that number is stored as a byte. Use the table to read the door display.',
      puzzles: [
        {
          kind: 'type',
          q: 'The display on Door B2 shows this status word. What does it say?',
          code: '01001100 01001111 01000011 01001011',
          table: [['01000011', 'C'], ['01000101', 'E'], ['01001011', 'K'], ['01001100', 'L'], ['01001110', 'N'], ['01001111', 'O'], ['01010000', 'P']],
          answer: 'LOCK',
          wrongHint: 'Match each group of 8 digits, one by one, with a row of the table.',
          why: 'L-O-C-K: the door locked itself after too many failed swipes. A lockout like this is a defense that slows down guessing attacks.'
        },
        {
          kind: 'type',
          q: 'An hour later the display changed. What does it say now?',
          code: '01001111 01010000 01000101 01001110',
          table: [['01000011', 'C'], ['01000101', 'E'], ['01001011', 'K'], ['01001100', 'L'], ['01001110', 'N'], ['01001111', 'O'], ['01010000', 'P']],
          answer: 'OPEN',
          wrongHint: 'The first group is the same letter as the second letter of LOCK.',
          why: 'O-P-E-N. Anyone with an ASCII table can read binary, so binary hides nothing. Who unlocked the door, and how? That is a question for the logs (Mission 6).'
        }
      ],
      hints: [
        'Copy the first 8 digits, find the same 8 digits in the table, write the letter. Repeat.',
        'First status word: the first group 01001100 is L.'
      ]
    },
    {
      type: 'choice',
      title: 'How big is that transfer?',
      intro: 'File sizes count bytes: a [[kilobyte]] (KB) is about a thousand bytes, a [[megabyte]] (MB) about a million and a [[gigabyte]] (GB) about a billion.',
      questions: [
        {
          q: 'Which is bigger?',
          options: [
            { text: '1 GB', correct: true, why: 'Correct. 1 GB is about 1,000 MB.' },
            { text: '1 MB', why: 'Not quite. MB is a million bytes; GB is about a billion, so 1 GB is about 1,000 times bigger.' },
            { text: 'They are the same size', why: 'No. The letter in front (K, M, G) changes the size a lot: each step is about 1,000 times bigger.' }
          ]
        },
        {
          q: 'How many bytes does the password "Halcyon2026" take if each character is stored as one ASCII byte?',
          options: [
            { text: '11 bytes', correct: true, why: 'Correct. H-a-l-c-y-o-n-2-0-2-6 is 11 characters, so 11 bytes.' },
            { text: '8 bytes', why: 'Not quite. Count every letter and digit: there are 11 characters, so 11 bytes.' },
            { text: '88 bytes', why: 'Close idea, wrong unit: 11 characters × 8 bits = 88 bits, which is 11 bytes.' }
          ]
        },
        {
          q: 'Workstation hf-ws-019 sent 4.2 GB to an outside address. Its normal daily report is about 2 MB. What should you think?',
          options: [
            { text: 'It is about 2,000 times bigger than normal. Investigate: it could be data theft.', correct: true, why: 'Correct. 4.2 GB is about 4,200 MB, roughly 2,000 times the usual size. Large unexpected uploads can mean [[exfiltration]]. Report it and check what was sent.' },
            { text: 'It is about the same as usual, nothing to do.', why: 'No. GB is about 1,000 times bigger than MB, so this transfer is huge compared to normal.' },
            { text: 'It is smaller than usual, so it is safe.', why: 'No. 4.2 GB is far bigger than 2 MB, not smaller.' }
          ]
        }
      ],
      hints: [
        'Order from small to big: byte, KB, MB, GB. Each step is about 1,000 times bigger.',
        'One ASCII character = one byte. Count the characters.'
      ]
    }
  ],
  debrief: {
    defended: [
      'You read the door log and spotted 10 failed swipes at 03:00, when the warehouse was closed.',
      'You flagged a transfer about 2,000 times bigger than normal as possible [[exfiltration]].'
    ],
    learned: [
      'A [[bit]] is a 0 or 1. A [[byte]] is 8 bits and holds a value from 0 to 255.',
      'In [[binary]], each place is worth double the one on its right: 1, 2, 4, 8, 16, 32, 64, 128.',
      '[[ascii|ASCII]] turns letters into numbers, so text is stored as bytes. Anyone with the table can read it: binary is not secret.',
      'KB, MB, GB: each is about 1,000 times bigger than the one before. Knowing normal sizes helps you spot unusual ones.'
    ]
  }
});
