# CyberQuest

A browser game that teaches cybersecurity from zero, by playing.
You are an agent on the security team of **Halcyon Freight**, a fictional shipping company.

> Every company, person, file, email, alert and machine in this game is a **simulation**.
> Nothing in it connects to or attacks a real system.

**Play online:** https://cyberquest-gamma.vercel.app (or https://wafasghairi.github.io/cyberquest/) Anyone can look around; starting a mission needs a free account.

**Open source:** the code is on https://github.com/wafasghairi/cyberquest under the [MIT license](LICENSE).

## Play

Worlds 4 to 8 contain real Python and SQL. The first time you open such a task, the browser downloads Python
(a few MB, about 2 to 10 seconds) from cdn.jsdelivr.net. After that it is kept in the browser cache.


- **On your computer:** double-click `index.html`. No install and no server needed.
  (Fonts load from Google Fonts when you are online; offline, the game uses your system fonts.)
- **Online:** see "Publish on GitHub Pages" below.

Progress is saved in your browser (localStorage). Use **Settings → Export save** to keep a copy,
and **Import save** to load it on another device or browser.

**Online accounts (optional, free):** follow [SETUP-ACCOUNTS.md](SETUP-ACCOUNTS.md) to make players sign in
with an email and password (through Supabase). Progress then follows each player to any device.

## The workstation

- **Opening sequence:** terminal boot, ACCESS GRANTED, then you choose a codename (first visit only).
  Any key or tap skips it. Returning players get a short version.
- **Network map:** one node per world: locked, open or secured. Click a node to see its missions.
- **Ops window:** world missions, briefings, mini-games, results, glossary and profile.
- **Terminal:** type `help`. Commands: `missions`, `start`, `start 1`, `start w1-m1`, `profile`,
  `theme cyan`, `clear`, `map`, `setup`, `glossary`, `settings`.
- **Alert feed:** fictional security alerts for atmosphere, plus your own game events.
- **Desktop:** drag windows by their title bar, double-click a title bar to maximize, close with ×,
  reopen from the dock at the bottom. **Phone:** the dock becomes tabs.
- **Real Lab:** optional step-by-step guides for real Linux: OverTheWire Bandit, WSL, Kali in VirtualBox, and safety rules.
  Nothing has to be installed to play. Finished steps are saved.
- **Languages:** English, Arabic, French and Tunisian (Derja), picked from the globe menu in the top bar or on the start screen. Arabic and Tunisian switch the page to right-to-left. Menus, missions, lab screens, glossary, Real Lab guides, badges and alerts are translated (texts in `data/lang/`). Commands, code, terminal output and simulated data stay in English, as on real machines. To change mission texts, use `tools/mission-texts.js` and `tools/build-mission-lang.js`; for the glossary, guides, badges and alerts use `tools/build-extra-lang.js`.
- **Next up:** the home panel always shows one clear next mission with a big start button, and each world's missions as a numbered path.
- **Settings:** sound (off until you turn it on), animations, matrix rain (off for new players), terminal and alerts on the home screen (folded by default), language, accent colour, codename, save tools.
  Animations and rain also stop when your device asks for reduced motion.

## Current content

| World | Missions ready |
|---|---|
| 1. Digital Foundations | M1 Badge In, M2 Bits & Bytes, M3 Encoding Is Not Encryption, M4 Password Lab, M5 The Inbox, M6 First Look at Logs, BOSS Monday Morning Incident |
| 2. Networking | Recon, Subnets, Open Doors, On the Wire, Poisoned, Gatekeeper, BOSS The Printer That Talked Too Much |
| 3. Linux | Lost in the Files, Locks and Keys, Write It Once, Borrowed Crown, The Strange Bit, Clockwork, The Last Gate, BOSS Zero to Root |
| 4. Python and SQL | First Code, Log Eater, Build Your Own Tools, Ask the Database, Never Trust Input, BOSS The Automatic Analyst |
| 5. Security Fundamentals | Broken Ciphers, Blocks and Nonces, Keys for Strangers, Paper Identity, Think Like Both, The Domain, BOSS The Weakest Link |
| 6. Web Security | How the Web Talks, Text Stays Text, Who May See This?, Passwords Sessions Files, BOSS Release Day |
| 7. Blue Team and SOC | First Shift in the SOC, Write Detection Rules, The Timeline, Triage a Sample, BOSS Night of the Breach |
| 8. Specializations and Career | Choose Your Path, Up in the Cloud, Your Portfolio, BOSS Capstone: Security Lead |

## Roadmap

From World 2 on, the core of the game is **labs**: simulated machines you explore from a terminal, with flags to capture,
then a defense and report part. Help fades step by step: Guided, Easy, Medium, Hard.

| World | Topics | Final lab |
|---|---|---|
| 2. Networking | Done | Done |
| 3. Linux | Done | Done |
| 4. Python and SQL | Done | Done |
| 5. Security core | Done | Done |
| 6. Web security | Done: secure web code, reviews and repairs | Done |
| 7. Blue team | Done | Done |
| 8. Specialisation | Done | Done |

All 8 worlds are built. Web attack practice is left to the free, legal PortSwigger Web Security Academy;
World 6 focuses on finding and fixing weaknesses in code.

Limits of a free static site: machines are simulated, answers can be found in the source code, and there is no
leaderboard. For real machines, practise in parallel on legal training sites.

## How the project is organised

```
index.html            the only page (workstation layout, dialogs)
css/
  base.css            colours, fonts, buttons, themes
  layout.css          top bar, dock, dialogs, toasts
  windows.css         movable windows / phone tabs
  map.css             network map
  terminal.css        terminal, briefing window, glossary terms, alert feed
  games.css           world panel, mission steps, mini-games, results
  fx.css              matrix rain, boot, glitch, connecting, result banners
  decoder.css         decoder mini-game (bit switches, code blocks, lookup tables, decoding workbench)
  hashlab.css         hashlab mini-game (hasher, leaked hash, wordlist)
  phishing.css        phishing mini-game (simulated inbox, link inspection, red flags)
  logs.css            logs mini-game (log viewer, filter, line selection)
  lab.css             lab screen (objectives next to a terminal), phone bar for the sort game
js/
  loader.js           namespace + loads mission files listed in data/worlds.js
  state.js            save, export, import, reset, codename
  cloud-config.js     your Supabase URL and publishable key (empty = no accounts)
  cloud.js            sign in, create account, password reset, online save
  art.js              icons, avatars and drawings (SVG, no image files)
  screens.js          side menu screens: missions, labs, skills, achievements, profile
  audio.js            sound effects made in code
  fx.js               glitch, XP counter, "connecting to target"
  glossary.js         [[term]] links and "new term" boxes
  progress.js         XP, ranks, unlocking, badges
  desk.js             windows: drag, close, maximize, dock, phone tabs
  ui.js               Ops window screens, top bar, glossary, profile
  map.js              network map nodes
  hub.js              world panel and "back to map"
  guide.js            Real Lab guides screen
  mission.js          connect -> briefing -> steps -> results, hints
  feed.js             alert feed
  terminal.js         terminal commands
  rain.js             matrix rain
  boot.js             opening sequence
  settings.js         settings dialog
  main.js             start-up
  sha256.js           real SHA-256 in plain JavaScript (used by the Password Lab)
  games/              one file per mini-game type: sort, choice, decoder, hashlab, phishing, logs, lab, code, siem
  code/               real Python and SQL in the browser (Pyodide, loaded from the internet the first time)
    harness.js        runs and tests the player's code
    runner.js         background worker, 10 second limit
  lab/                the lab engine (no page code, so it can be tested with Node)
    machines.js       simulated machines, files, permissions, network, scope
    syntax.js         reads Bash text: quotes, variables, $( ), loops, if
    shell.js          runs commands and scripts, users, sessions, PATH, SUID, Tab completion
    files.js, text.js cat, grep, head, sort, uniq, wc ... sed, cut, tr, diff, xxd, nano
    linux.js          rights and groups, chmod, chown, find, cp, mv, rm, test
    accounts.js       sudo rules, su, shells, less, cron and time, SSH keys
    nettools.js       ip, ping, nmap, nc, ssh and the man pages
    web.js            curl for http, https and ftp, websites with their own logic
    system.js         systemctl, ss, dig, tcpdump
    admin.js          ipcalc, traceroute, iptables, tee
data/
  worlds.js           the 8 worlds and the list of mission files
  ranks.js, badges.js, glossary-terms.js, alerts.js
  guides.js           texts of the Real Lab guides
  halcyon.js          building blocks for the simulated company network
  missions/wN/*.js    one file per mission
tests/                node tests/all-labs.js, all-code.js (needs Python), all-siem.js, bash.js (not needed to play)
```

## Add a mission (no engine changes)

1. Copy an existing mission file, for example `data/missions/w1/m1-badge-in.js`.
2. Change `id`, `code`, `title` and the steps. Each step's `type` must match a file in `js/games/`.
3. Add one line to that world's `missions` list in `data/worlds.js`.
   For a lab, the LAST hint of each objective must contain the full commands in `backticks`: `node tests/all-labs.js`
   types exactly these, and Continue / Reset machines replay them.
4. If you use a new term, add it to `data/glossary-terms.js` and write it as `[[key]]` or `[[key|shown text]]`.

5. If the skill needs real Linux, a virtual machine or any program, never just say "install it": add or extend a guide in
   `data/guides.js` and link it from the mission with `real: { guide: 'wsl', text: '...' }`. Check commands and links on the official pages.

## Publish on GitHub Pages (free)

1. Create a free account on github.com, then a new **public** repository, for example `cyberquest`.
2. Upload every file and folder in this folder (**Add file → Upload files**, or use git).
   Uploading again later replaces the old files.
3. In the repository, go to **Settings → Pages**. Under "Build and deployment", choose
   **Source: Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. After a minute or two the page shows your link: `https://YOUR-USERNAME.github.io/cyberquest/`.
