/* World 1, Mission 3: Encoding Is Not Encryption */
CQ.addMission({
  id: 'w1-m3',
  world: 1,
  code: 'M3',
  title: 'Encoding Is Not Encryption',
  xp: 140,
  minutes: 9,
  briefing: {
    from: 'Ops Lead Sam',
    lines: [
      'Good work on the door logs. Now a classic mistake: people "hiding" secrets with [[encoding]].',
      'Reception keeps sticky notes written in [[hex]] "so visitors cannot read them". And a config file on server hf-srv-03 stores the admin password in [[base64|Base64]].',
      'Your job: decode them, prove they were never protected, and recommend the real fix.',
      'The note, the server and the passwords are all part of the training [[simulation]].'
    ]
  },
  steps: [
    {
      type: 'decoder',
      title: 'The sticky note',
      intro: '[[hex|Hex]] (hexadecimal) counts with 16 digits: 0-9, then A-F for 10 to 15. Two hex digits make exactly one byte, so it is a short way to write binary. Use the table to read the note.',
      puzzles: [
        {
          kind: 'type',
          q: 'The note says: "Wi-Fi name, in hex". What is the network name?',
          code: '57 49 46 49',
          table: [['45', 'E'], ['46', 'F'], ['49', 'I'], ['4E', 'N'], ['53', 'S'], ['57', 'W']],
          answer: 'WIFI',
          wrongHint: 'Match each pair of hex digits with one row of the table.',
          why: '57 49 46 49 = W-I-F-I. Two hex digits per letter: 57 is the ASCII code of W written in hex.'
        },
        {
          kind: 'type',
          q: 'Hex FF is the biggest value of one byte. What is it as a normal number?',
          code: 'FF',
          answer: '255',
          wrongHint: 'F means 15. The left digit is worth 16 times its value: 15 × 16 + 15.',
          why: 'FF = 15 × 16 + 15 = 255, the same as binary 11111111. Hex is just a shorter way to write bytes.'
        }
      ],
      hints: [
        'Copy one pair (like 57), find it in the left column of the table, write the letter on the right.',
        'The note starts with W.'
      ]
    },
    {
      type: 'decoder',
      title: 'The decoding workbench',
      intro: 'Analysts rarely decode by hand. They try decodings until the output makes sense. Recognise the clues: binary has only 0 and 1; hex has 0-9 and A-F; Base64 mixes upper and lower case letters, digits, + and /, and often ends with =.',
      puzzles: [
        {
          kind: 'tool',
          q: 'hf-srv-03 config file: admin_password = "SGFsY3lvbjIwMjYh". Which decoding works, and what is the password?',
          code: 'SGFsY3lvbjIwMjYh',
          answer: 'Halcyon2026!',
          wrongHint: 'Try each decoding on the workbench. Type the readable result exactly, including any symbol at the end.',
          why: 'Base64 gives Halcyon2026!. Anyone who can read this file now has the admin password. No key was needed.'
        },
        {
          kind: 'tool',
          q: 'A second note: "4f 70 65 6e 53 65 73 61 6d 65". What does it say?',
          code: '4f 70 65 6e 53 65 73 61 6d 65',
          answer: 'OpenSesame',
          wrongHint: 'Only the digits 0-9 and letters a-f appear. Which encoding uses exactly those?',
          why: 'Hex gives OpenSesame. Lower case a-f is still hex. If you tried Base64, it also produced output, but gibberish: you know an encoding is right when the result makes sense.'
        },
        {
          kind: 'tool',
          q: 'Backup script on hf-srv-03: "YmFja3VwLWtleTogVHI0Y2szcg==". What is hidden in it?',
          code: 'YmFja3VwLWtleTogVHI0Y2szcg==',
          answer: 'backup-key: Tr4ck3r',
          accept: ['Tr4ck3r'],
          wrongHint: 'The two = signs at the end are a strong clue. Type the whole decoded line, or just the key after the colon.',
          why: 'Base64 gives "backup-key: Tr4ck3r". The = signs at the end are padding, a typical sign of Base64. That is a second secret exposed in plain sight.'
        }
      ],
      hints: [
        'Mixed upper and lower case letters plus digits usually means Base64. Only 0-9 and a-f means hex.',
        'Press each decoding button once and keep the one whose output is readable.'
      ]
    },
    {
      type: 'choice',
      title: 'Protected or not?',
      intro: '[[encoding|Encoding]] changes how data is written so computers can store or send it. Anyone can reverse it. [[encryption|Encryption]] scrambles data so only someone with the secret [[key]] can read it.',
      questions: [
        {
          q: 'The admin password was stored in Base64. Was it protected?',
          options: [
            { text: 'No. Base64 is encoding: anyone can decode it, no key needed.', correct: true, why: 'Correct. You just did it in seconds. Encoding is not a security control.' },
            { text: 'Yes, because it does not look like a password.', why: 'No. Looking strange is not protection. Attackers try Base64 first, exactly as you did.' },
            { text: 'Yes, as long as the file name is secret.', why: 'No. Anyone who can open the file can decode it. Hiding the name does not change that.' }
          ]
        },
        {
          q: 'What makes encryption different from encoding?',
          options: [
            { text: 'Encryption needs a secret key to turn the data back into readable text.', correct: true, why: 'Correct. Without the key, encrypted data stays unreadable, even if the attacker knows which method was used.' },
            { text: 'Encryption uses more letters and numbers.', why: 'No. Base64 also uses letters and numbers. The difference is the secret key.' },
            { text: 'There is no difference; they are two names for the same thing.', why: 'No. Encoding can be reversed by anyone. Encryption cannot be reversed without the key.' }
          ]
        },
        {
          q: 'What should Halcyon Freight do about the passwords in hf-srv-03\'s files?',
          options: [
            { text: 'Change both passwords now, remove them from the files, and keep secrets in an encrypted password vault that only the right people can open.', correct: true, why: 'Correct. They were exposed, so they must be changed. Then store secrets encrypted, with limited access.' },
            { text: 'Encode them in Base64 twice to make them harder.', why: 'No. Twice-encoded is still encoded: decode twice and you have it. Still no key needed.' },
            { text: 'Rename "admin_password" to "x1" so nobody notices it.', why: 'No. Hiding the name is not protection, and the password is still readable.' }
          ]
        }
      ],
      hints: [
        'Ask: does reading it need a secret key? If not, it is not protected.',
        'A secret that was exposed must be changed, not just hidden better.'
      ]
    },
    {
      type: 'sort',
      title: 'Encoding, encryption or hashing?',
      prompt: 'One more family: [[hashing]] makes a one-way fingerprint of data. You will use it in the Password Lab. Sort each item.',
      bins: [
        { id: 'enc', label: 'Encoding (anyone can reverse)' },
        { id: 'cry', label: 'Encryption (needs a key)' },
        { id: 'hash', label: 'Hashing (one-way)' }
      ],
      items: [
        { text: 'Base64', bin: 'enc', why: 'Base64 is encoding: a fixed rule anyone can reverse.' },
        { text: 'Hex', bin: 'enc', why: 'Hex is just another way to write bytes: encoding.' },
        { text: 'ASCII', bin: 'enc', why: 'ASCII turns letters into numbers. Anyone with the table can read it: encoding.' },
        { text: 'AES (a common encryption method)', bin: 'cry', why: 'AES is a widely used encryption method. Without the key, the data stays unreadable.' },
        { text: 'The padlock connection to a website (HTTPS)', bin: 'cry', why: '[[https|HTTPS]] encrypts the data between your browser and the website, so people on the network cannot read it.' },
        { text: 'A message only the person with the secret key can read', bin: 'cry', why: 'Needing a secret key to read is the definition of encryption.' },
        { text: 'SHA-256 fingerprint of a password', bin: 'hash', why: 'SHA-256 is a hash function: it makes a fixed-size fingerprint that cannot be turned back into the password.' },
        { text: 'A one-way fingerprint that cannot be turned back into the data', bin: 'hash', why: 'One-way is what makes it hashing.' }
      ],
      hints: [
        'Ask two questions: can anyone reverse it? (encoding) Does it need a key? (encryption)',
        'If it can never be turned back at all, it is hashing.'
      ]
    }
  ],
  debrief: {
    defended: [
      'You proved the "protected" passwords on hf-srv-03 were readable by anyone, so they can be changed before an attacker finds them.',
      'You recommended the real fix: change exposed secrets and store them encrypted, with limited access.'
    ],
    learned: [
      '[[hex|Hex]] uses 0-9 and A-F; two hex digits = one byte. [[base64|Base64]] uses letters, digits, + and /, and often ends with =.',
      '[[encoding|Encoding]] can be reversed by anyone. It hides nothing.',
      '[[encryption|Encryption]] needs a secret [[key]] to read. [[hashing|Hashing]] is one-way.',
      'Defense: never store passwords in files, change any secret that was exposed, use an encrypted password vault.'
    ]
  }
});
