/* World 1, Mission 4: Password Lab */
CQ.addMission({
  id: 'w1-m4',
  world: 1,
  code: 'M4',
  title: 'Password Lab',
  xp: 150,
  minutes: 10,
  briefing: {
    from: 'Ops Lead Sam',
    lines: [
      'Bad news, recruit. Old test server hf-test-02 was left open and its password database leaked: a [[breach]].',
      'The passwords were stored as [[hashing|hashes]], with nothing extra added. Today you think like an attacker for a moment to find which staff are at risk, then you fix the problem.',
      'Rule of the job: only ever test passwords you are authorised to test. Here that means this training copy.',
      'The server, the leak and the accounts are all part of the [[simulation]].'
    ]
  },
  steps: [
    {
      type: 'sort',
      title: 'Weak or strong?',
      prompt: 'Attackers guess the common passwords and patterns first. Length and randomness make a password hard to guess. A [[passphrase]] of several random words is long and still easy to remember. Sort these passwords.',
      bins: [
        { id: 'weak', label: 'Weak: easy to guess' },
        { id: 'strong', label: 'Strong: hard to guess' }
      ],
      items: [
        { text: '123456', bin: 'weak', why: '123456 is one of the most common passwords in the world. Attackers try it first.' },
        { text: 'qwerty', bin: 'weak', why: 'qwerty is the first row of letters on the keyboard. Keyboard patterns are in every attacker\'s list.' },
        { text: 'Halcyon2026', bin: 'weak', why: 'Company name + year is one of the first things an attacker guesses for a company account.' },
        { text: 'Summer2024!', bin: 'weak', why: 'Season + year + "!" is a very common pattern. The "!" at the end does not fool guessing tools.' },
        { text: 'Fr3ight!', bin: 'weak', why: 'Only 8 characters, and swapping letters for look-alike numbers (e → 3) is a trick guessing tools already try.' },
        { text: 'violet-tractor-harbor-moon', bin: 'strong', why: 'Four random words: long, not a common phrase, and easy to remember. That is a good passphrase.' },
        { text: 'kettle-glacier-orbit-tulip-38', bin: 'strong', why: 'Five random words and a number: very long and random.' },
        { text: '20 random characters made by a password manager', bin: 'strong', why: 'A [[password-manager|password manager]] can create and remember long random passwords for you.' }
      ],
      hints: [
        'Ask: would this be on a list of common passwords, or follow a pattern like name + year?',
        'Only three are strong: the two random-word passphrases and the password-manager one.'
      ]
    },
    {
      type: 'hashlab',
      title: 'How passwords are stored',
      intro: 'A good system never stores your password. It stores its hash: a one-way fingerprint. When you log in, it hashes what you type and compares the two fingerprints. This lab uses SHA-256, a real hash function. Type the words below.',
      wordlist: [],
      puzzles: [
        {
          kind: 'compare',
          q: 'Hash "Halcyon", then "halcyon" (small h). Compare the two hashes.',
          texts: ['Halcyon', 'halcyon'],
          why: 'One small change gives a completely different hash. And there is no way to calculate backwards from a hash to the password.'
        },
        {
          kind: 'compare',
          q: 'Hash a single letter "a", then a long sentence: "the warehouse opens at seven". Compare their length.',
          texts: ['a', 'the warehouse opens at seven'],
          why: 'Both hashes are 64 characters. A SHA-256 hash is always the same size, whatever goes in, so the hash does not even reveal how long the password was.'
        }
      ],
      hints: [
        'Type the text exactly as shown. Capital letters matter.',
        'The puzzle finishes by itself once every listed text has been hashed.'
      ]
    },
    {
      type: 'hashlab',
      title: 'Check the leaked hashes',
      intro: 'If hashes cannot be reversed, how do attackers get passwords? They guess: hash common passwords and look for a match. That is a [[dictionary-attack|dictionary attack]]. Run one on the leaked training data to find which staff must change their password.',
      wordlist: ['123456', 'password', 'qwerty', 'letmein', 'dragon', 'sunshine', 'football', 'iloveyou', 'Summer2024!', 'Halcyon2026'],
      puzzles: [
        {
          kind: 'crack',
          q: 'Account j.okafor. Is the password in the wordlist?',
          account: 'j.okafor',
          secret: 'sunshine',
          inList: true,
          wrongHint: 'It is in the list. Tap the words one by one and watch for MATCH.',
          why: '"sunshine" matched. A common word falls to a dictionary attack in seconds. j.okafor must change this password.'
        },
        {
          kind: 'crack',
          q: 'Account d.haddad. Is the password in the wordlist?',
          account: 'd.haddad',
          secret: 'Halcyon2026',
          inList: true,
          wrongHint: 'It is in the list. Attackers add the company name and year to their lists.',
          why: '"Halcyon2026" matched. Attackers add company names and years to their wordlists. d.haddad must change it too.'
        },
        {
          kind: 'crack',
          q: 'Account s.ng. Try the wordlist. If nothing matches, say so.',
          account: 's.ng',
          secret: 'violet-tractor-harbor-moon',
          inList: false,
          why: 'No match. s.ng uses a long random passphrase that is in no wordlist, and trying every possible combination would take far too long. That is why length and randomness matter.'
        }
      ],
      hints: [
        'Tap each word in the wordlist. When the hash below matches the leaked hash, you will see MATCH.',
        'For s.ng, try all ten words. If none matches, press "Not in the wordlist".'
      ]
    },
    {
      type: 'choice',
      title: 'Lock it down',
      intro: 'Finding weak passwords is only half the job. Now choose the defenses.',
      questions: [
        {
          q: 'd.haddad also used "Halcyon2026" for a personal shopping site. What is the risk?',
          options: [
            { text: 'Attackers who get it from one site will try it on Halcyon accounts too.', correct: true, why: 'Correct. Trying leaked passwords on other sites is called [[credential-stuffing|credential stuffing]]. A unique password for every site stops it.' },
            { text: 'No risk: the two sites are different companies.', why: 'No. Attackers know people reuse passwords, so they try leaked ones everywhere.' },
            { text: 'Only the shopping site is at risk.', why: 'No. Every site that uses the same password is at risk once one of them leaks.' }
          ]
        },
        {
          q: 'How can staff have a long, unique password for every account without forgetting them?',
          options: [
            { text: 'Use a password manager.', correct: true, why: 'Correct. It creates long random passwords and remembers them. You only need one strong passphrase to unlock it.' },
            { text: 'Write them all in a text file on the desktop.', why: 'No. Anyone who gets into the computer gets every password. Remember the config file in Mission 3?' },
            { text: 'Use the same strong password everywhere.', why: 'No. One leak would expose every account. Each account needs its own password.' }
          ]
        },
        {
          q: 'An attacker has the right password for j.okafor, but the login asks for a code from j.okafor\'s phone app. What stopped the attacker?',
          options: [
            { text: 'Multi-factor authentication (MFA).', correct: true, why: 'Correct. [[mfa|MFA]] asks for a second proof, like a code from your phone. A stolen password alone is not enough.' },
            { text: 'The password was too long.', why: 'No. In this story the attacker had the right password. Something else stopped them.' },
            { text: 'The antivirus.', why: 'No. Antivirus looks for malware. The extra login step is MFA.' }
          ]
        },
        {
          q: 'When the team rebuilds the server, they will add a [[salt]] before hashing each password. Why does that help?',
          options: [
            { text: 'Two people with the same password get different hashes, so attackers cannot crack many accounts with one match or use lists of ready-made hashes.', correct: true, why: 'Correct. A random salt per account makes every hash unique. Good systems also use slow hash functions designed for passwords, so each guess costs the attacker more time.' },
            { text: 'Salt makes the hash reversible for the admin.', why: 'No. A salted hash is still one-way. Nobody can reverse it.' },
            { text: 'Salt makes the password shorter.', why: 'No. The salt is extra random data added before hashing. It does not change your password.' }
          ]
        }
      ],
      hints: [
        'Reused password = one leak opens many doors. Second proof of identity = MFA.',
        'A salt is random data added to each password before hashing, different for every account.'
      ]
    }
  ],
  debrief: {
    defended: [
      'You found that j.okafor and d.haddad used guessable passwords, so they can change them before a real attacker tries.',
      'You chose the defenses: unique passwords in a [[password-manager|password manager]], [[mfa|MFA]] and salted hashes.'
    ],
    learned: [
      'Strong = long and random. A [[passphrase]] of random words is strong and easy to remember.',
      '[[hashing|Hashing]] is one-way: one small change gives a totally different hash, and you cannot calculate backwards.',
      'Attackers guess instead: a [[dictionary-attack|dictionary attack]] hashes common passwords and looks for matches.',
      'Defenses: unique passwords for every site, a password manager, MFA, and salted, slow password hashing on the server.'
    ]
  }
});
