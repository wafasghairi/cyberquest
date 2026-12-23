/* World 1, Mission 1: Badge In */
CQ.addMission({
  id: 'w1-m1',
  world: 1,
  code: 'M1',
  title: 'Badge In',
  xp: 100,
  minutes: 6,
  briefing: {
    from: 'Ops Lead Sam',
    lines: [
      'Welcome to the Halcyon Freight security team, recruit.',
      'You cannot defend a computer until you know what is inside it. First, sort a workstation into [[hardware]], [[software]] and [[data]].',
      'Then we check a strange file a colleague found in their Downloads folder.',
      'Reminder: this is a [[simulation]]. Fictional company, fictional files. Nothing here touches a real machine.'
    ]
  },
  steps: [
    {
      type: 'sort',
      title: 'Sort the workstation',
      prompt: 'Tap an item, then tap the box where it belongs. Press Check when everything is placed.',
      bins: [
        { id: 'hw', label: 'Hardware' },
        { id: 'sw', label: 'Software' },
        { id: 'data', label: 'Data' }
      ],
      items: [
        { text: 'Keyboard', bin: 'hw', why: 'You can touch it. Physical parts are hardware.' },
        { text: 'RAM chip', bin: 'hw', why: '[[ram|RAM]] is a physical memory chip inside the computer, so it is hardware.' },
        { text: 'SSD drive', bin: 'hw', why: 'An [[ssd|SSD]] is the physical drive that keeps files when the power is off: hardware.' },
        { text: 'Windows', bin: 'sw', why: 'Windows is an [[os|operating system]]: the main software that runs the computer.' },
        { text: 'Web browser', bin: 'sw', why: 'A browser is a program, so it is software.' },
        { text: 'Antivirus program', bin: 'sw', why: 'Antivirus is a program that looks for [[malware]]. Programs are software.' },
        { text: 'shipping_list.xlsx', bin: 'data', why: 'A spreadsheet file is information the computer stores: data.' },
        { text: 'A customer\'s home address', bin: 'data', why: 'Customer details are data, and protecting them is part of your job.' },
        { text: 'warehouse_photo.jpg', bin: 'data', why: 'A photo is stored information: data.' }
      ],
      hints: [
        'Ask yourself: can I touch it? If yes, it is hardware.',
        'Does it give the computer instructions? Then it is software. Is it information being kept? Then it is data.'
      ]
    },
    {
      type: 'choice',
      title: 'The CIA triad',
      intro: 'Security teams protect three things, called the [[cia|CIA triad]]: [[confidentiality]], [[integrity]] and [[availability]]. Which one was broken in each case?',
      questions: [
        {
          q: 'Someone outside the company copies the list of customer addresses.',
          options: [
            { text: 'Confidentiality', correct: true, why: 'Correct. People who should not see the data saw it. Secrecy was broken.' },
            { text: 'Integrity', why: 'Not quite. The data was copied, not changed. Integrity is about data staying correct.' },
            { text: 'Availability', why: 'Not quite. Staff can still use the list. Availability is about systems working when needed.' }
          ]
        },
        {
          q: 'An attacker changes the delivery address of 40 parcels in the shipping database.',
          options: [
            { text: 'Confidentiality', why: 'Not quite. The big problem is that the data is now wrong, not only that someone saw it.' },
            { text: 'Integrity', correct: true, why: 'Correct. Someone who should not changed the data, so it can no longer be trusted.' },
            { text: 'Availability', why: 'Not quite. The database still works. The information inside it is what is wrong.' }
          ]
        },
        {
          q: 'The parcel-tracking server crashes and nobody can track deliveries for a day.',
          options: [
            { text: 'Confidentiality', why: 'Not quite. Nobody saw secret data. The problem is that nobody could use the system.' },
            { text: 'Integrity', why: 'Not quite. Nothing was changed. The system simply stopped working.' },
            { text: 'Availability', correct: true, why: 'Correct. The system was not available when people needed it.' }
          ]
        }
      ],
      hints: [
        'Confidentiality = who can SEE it. Integrity = is it still CORRECT. Availability = does it WORK when needed.',
        'Copying is about seeing. Changing is about correctness. Crashing is about working.'
      ]
    },
    {
      type: 'sort',
      title: 'Check the Downloads folder',
      prompt: 'A [[extension|file extension]] is the part after the last dot in a file name. Sort these files: does opening them show a document or picture, or can they run code?',
      bins: [
        { id: 'doc', label: 'Opens as a document or picture' },
        { id: 'code', label: 'Can run code: be careful' }
      ],
      items: [
        { text: 'report.pdf', bin: 'doc', why: '.pdf is a document format. It opens in a PDF reader.' },
        { text: 'warehouse_photo.jpg', bin: 'doc', why: '.jpg is a picture format.' },
        { text: 'notes.txt', bin: 'doc', why: '.txt is plain text. It cannot run code by itself.' },
        { text: 'invoice.pdf.exe', bin: 'code', why: 'Only the LAST extension counts. This is .exe, an [[executable]] program pretending to be a PDF.' },
        { text: 'screensaver.scr', bin: 'code', why: '.scr is a Windows screen saver, and screen savers are programs. Attackers use .scr files to hide malware.' },
        { text: 'budget.xlsm', bin: 'code', why: '.xlsm is an Excel file that can contain [[macro|macros]]: small programs inside the document.' }
      ],
      hints: [
        'Only the letters after the LAST dot matter.',
        '.exe and .scr are programs. The "m" at the end of .xlsm means the file can hold macros.'
      ]
    },
    {
      type: 'choice',
      title: 'What do you do?',
      intro: 'On your colleague\'s screen the file showed as "invoice.pdf" with a PDF-looking icon. Nobody was expecting an invoice.',
      questions: [
        {
          q: 'Why did the screen show "invoice.pdf" and not "invoice.pdf.exe"?',
          options: [
            { text: 'Windows hides the extensions of known file types by default, so ".exe" was not shown.', correct: true, why: 'Correct. Windows hides known extensions unless you change that setting, and attackers count on it. The icon can be faked too.' },
            { text: 'The file turned itself into a PDF.', why: 'No. It is still an executable. Only the way it was displayed fooled your colleague.' },
            { text: 'PDF files always end in .exe.', why: 'No. A real PDF ends in .pdf. A file ending in .exe is a program.' }
          ]
        },
        {
          q: 'What is the safest next step?',
          options: [
            { text: 'Open it quickly to see what it is.', why: 'No. Opening an executable runs it. If it is malware, it starts working right away.' },
            { text: 'Rename it to invoice.pdf.', why: 'No. Renaming changes the name, not what is inside. It would still be a program, only better disguised.' },
            { text: 'Do not open it. Report it to the security team, and delete it when they say so.', correct: true, why: 'Correct. Reporting lets the team check whether other people received the same file.' },
            { text: 'Forward it to coworkers to ask if they know it.', why: 'No. That spreads a possible malware file to more people.' }
          ]
        },
        {
          q: 'Which setting helps everyone spot this trick next time?',
          options: [
            { text: 'Show file extensions in the file explorer.', correct: true, why: 'Correct. With extensions visible, "invoice.pdf.exe" shows its real ending.' },
            { text: 'Make the screen brighter.', why: 'No. Brightness does not reveal hidden extensions.' },
            { text: 'Turn off the antivirus so it stops warning.', why: 'No. Antivirus is one of your defenses. Keep it on.' }
          ]
        }
      ],
      hints: [
        'Think about what Windows shows in file names before you change any settings.',
        'Never run a file you did not expect. Hand it to the people whose job is to check it.'
      ]
    }
  ],
  debrief: {
    defended: [
      'You spotted an [[executable]] disguised as a PDF before anyone ran it.',
      'You reported it instead of spreading it.'
    ],
    learned: [
      'Hardware = physical parts. Software = programs. Data = stored information.',
      'The [[cia|CIA triad]]: Confidentiality (who can see it), Integrity (is it correct), Availability (does it work).',
      'Only the last file extension counts. .exe, .scr and macro files like .xlsm or .docm can run code.',
      'Defense: show file extensions, never open unexpected files, report them to security.'
    ]
  }
});
