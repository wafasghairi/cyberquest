/*
  CyberQuest: "Real Lab" guides: step-by-step help to use real Linux and virtual machines.
  Written for Windows 10/11 and checked against the official pages on 22 December 2026.
  Avoid version numbers here: link to the official page instead, so the guide does not go stale.
  Step: { id, title, text, cmd: ['...'], where, expect, fail, links: [{ name, url }] }
  Step ids are stored in the player's save: do not rename them.
*/
CQ.data.guides = [
  {
    id: 'bandit', title: 'Your first real server', time: '15 min', install: 'Nothing to install',
    when: 'Good from World 2 on. Needed for World 3 practice.',
    goal: 'Log in to a real Linux server on the internet, legally: the free game Bandit by OverTheWire.',
    note: 'This server exists so that people can practise on it. Play by the rules on its website.',
    steps: [
      { id: 'bandit-1', title: 'Open PowerShell and check SSH', where: 'Windows', text: 'Press the Windows key, type PowerShell, press Enter. Then type this command.',
        cmd: ['ssh -V'], expect: 'A line that starts with OpenSSH.',
        fail: 'If Windows does not know ssh: right-click PowerShell, choose "Run as administrator", and run: `Add-WindowsCapability -Online -Name OpenSSH.Client~~~~0.0.1.0`' },
      { id: 'bandit-2', title: 'Connect to the server', where: 'Windows PowerShell', text: 'The user is bandit0 and the port is 2220. The first time, answer yes, exactly as you did in the Recon lab.',
        cmd: ['ssh bandit0@bandit.labs.overthewire.org -p 2220'], expect: 'A welcome text and a question for the password.',
        fail: 'If it says "timed out", your school or work network may block it. Try from home or with a phone hotspot.' },
      { id: 'bandit-3', title: 'Log in', where: 'Bandit server', text: 'The password for the first level is bandit0. Nothing appears while you type: that is normal. Press Enter.',
        expect: 'A prompt like bandit0@bandit:~$. You are on a real Linux server.' },
      { id: 'bandit-4', title: 'Solve the first level', where: 'Bandit server', text: 'Read the goal of the level on the website, then use the commands you know. Keep the passwords you find in your password manager. Type `exit` to leave.',
        cmd: ['ls', 'cat readme'], links: [{ name: 'Bandit: rules and levels', url: 'https://overthewire.org/wargames/bandit/' }], expect: 'The password for the next level.' }
    ]
  },
  {
    id: 'wsl', title: 'Linux inside Windows (WSL)', time: '30 min', install: 'About 2-5 GB',
    when: 'Best choice for daily practice. Use it from World 3 on.',
    goal: 'A real Ubuntu Linux in a window, made by Microsoft and Canonical, free. Easier and lighter than a virtual machine.',
    note: 'You need Windows 11, or Windows 10 version 2004 (build 19041) or newer. On a Mac or on Linux, skip this guide: you already have a terminal.',
    steps: [
      { id: 'wsl-1', title: 'Check your Windows version', where: 'Windows', text: 'Press Windows + R, type winver and press Enter.', cmd: ['winver'], expect: 'Windows 11, or Windows 10 with build 19041 or higher.' },
      { id: 'wsl-2', title: 'Install', where: 'PowerShell as administrator', text: 'Save your work first, because you will restart. Press the Windows key, type PowerShell, right-click it and choose "Run as administrator".',
        cmd: ['wsl --install'], expect: 'Windows downloads Ubuntu and asks you to restart. Restart the computer.',
        fail: 'If you only see a help text, WSL is partly there already: run `wsl --install -d Ubuntu`. If it stays at 0.0%, run `wsl --install --web-download -d Ubuntu`.',
        links: [{ name: 'Microsoft: how to install WSL', url: 'https://learn.microsoft.com/en-us/windows/wsl/install' }] },
      { id: 'wsl-3', title: 'Create your Linux user', where: 'Ubuntu window', text: 'After the restart, open Ubuntu from the Start menu. Choose a user name in small letters and a new password. This is not your Windows password, and it stays invisible while you type.',
        expect: 'A prompt that ends with $.' },
      { id: 'wsl-4', title: 'Update and add tools', where: 'Ubuntu window', text: '`sudo` runs a command as administrator and asks for your Linux password. The first command refreshes and updates everything, the second installs three tools you know from the labs.',
        cmd: ['sudo apt update && sudo apt upgrade -y', 'sudo apt install -y nmap curl ipcalc'], expect: 'The prompt comes back without the word "error".',
        fail: 'If it cannot download anything, check that Windows itself is online, close the window and try again.' },
      { id: 'wsl-5', title: 'Run your first real scan', where: 'Ubuntu window', text: 'Scan your own machine. localhost always means "this computer", so this is always allowed.',
        cmd: ['ip a', 'nmap -sV localhost'], expect: 'The same kind of output as in the labs. "All ports closed" is a good result: nothing is open.' }
    ],
    undo: 'To remove it later, run `wsl --unregister Ubuntu` in PowerShell. Careful: this deletes every file inside that Linux, with no way back.'
  },
  {
    id: 'vm', title: 'Kali Linux in a virtual machine', time: '60-90 min', install: 'Plan 40 GB of free space',
    when: 'Only when you want a separate hacking machine. Useful from World 5 on.',
    goal: 'A virtual machine is a complete computer inside a window. If you break it, you go back to a saved copy. Kali is a free Linux made for security testing.',
    note: 'Recommended: 8 GB of memory or more. This guide is for PCs with an Intel or AMD processor.',
    steps: [
      { id: 'vm-1', title: 'Check your computer', where: 'Windows', text: 'Press Ctrl + Shift + Esc for the Task Manager. Open Performance, then CPU.',
        expect: 'The line "Virtualization: Enabled". Under Memory you see how much you have.',
        fail: 'If it says Disabled, it must be switched on in the BIOS/UEFI settings. Each maker does it differently: search for your computer model plus "enable virtualization". If you are unsure, use WSL first and ask someone to help.' },
      { id: 'vm-2', title: 'Install VirtualBox', where: 'Windows', text: 'VirtualBox runs the virtual machine. On the official page choose "Windows hosts", open the file and accept the standard settings. You do not need the Extension Pack.',
        links: [{ name: 'VirtualBox downloads', url: 'https://www.virtualbox.org/wiki/Downloads' }], expect: 'VirtualBox opens and shows an empty list of machines.' },
      { id: 'vm-3', title: 'Download Kali and 7-Zip', where: 'Windows', text: 'On the Kali page go to "Pre-built Virtual Machines" and take the VirtualBox file. It is several GB and ends in .7z. 7-Zip is the free program that opens it.',
        links: [{ name: 'Get Kali', url: 'https://www.kali.org/get-kali/' }, { name: '7-Zip', url: 'https://www.7-zip.org/' }], expect: 'A file like kali-linux-...-virtualbox-amd64.7z in your Downloads folder.' },
      { id: 'vm-4', title: 'Check that the file is genuine', where: 'Windows PowerShell', text: 'This is the hashing you learned in the Password Lab, used for real. Compare the result with the SHA256 sum on the Kali page, at least the first and last eight characters.',
        cmd: ['Get-FileHash $HOME\\Downloads\\kali-linux-*-virtualbox-amd64.7z'], expect: 'Exactly the same letters and numbers. Capital or small letters do not matter.',
        fail: 'If they differ, do not open the file. Delete it and download it again from the official page.' },
      { id: 'vm-5', title: 'Unpack and add the machine', where: 'Windows', text: 'Right-click the file, choose 7-Zip, then "Extract". In VirtualBox choose "Add" and select the file ending in .vbox in the new folder.',
        links: [{ name: 'Kali: import into VirtualBox, with pictures', url: 'https://www.kali.org/docs/virtualization/import-premade-virtualbox/' }], expect: 'Kali appears in the list.' },
      { id: 'vm-6', title: 'Start and log in', where: 'Kali', text: 'Select Kali and press Start. The user is kali and the password is kali. Everybody knows this password, so change it straight away: open a terminal and run the first command. Then update.',
        cmd: ['passwd', 'sudo apt update && sudo apt full-upgrade -y'], expect: 'A desktop, a new password, and an updated system. The update can take a while.',
        fail: 'If the machine does not start, check step 1 again. If it is very slow, close other programs or give it more memory under Settings, System.' },
      { id: 'vm-7', title: 'Take a snapshot', where: 'VirtualBox', text: 'Shut Kali down. In VirtualBox open Snapshots for this machine and take one. Call it "clean".',
        expect: 'A snapshot in the list. Whatever goes wrong later, you can return to this moment.' }
    ],
    undo: 'To remove it, right-click the machine in VirtualBox, choose Remove and delete all files.'
  },
  {
    id: 'safe', title: 'Rules for a safe home lab', time: '5 min', install: 'Nothing to install',
    when: 'Read this before you attack anything outside this game.',
    goal: 'Practise without harming yourself or others, and without breaking the law.',
    note: 'Tick each rule when you have understood it.',
    steps: [
      { id: 'safe-1', title: 'Only three kinds of targets', text: 'Your own machines, training sites that invite you, and systems whose owner gave you written permission. Your school, your job, your neighbour\'s Wi-Fi: not without permission.' },
      { id: 'safe-2', title: 'Choose the right network mode', text: 'In VirtualBox: NAT lets the machine use the internet but hides it from your home network. Use it for Kali. Host-only connects it only to your computer and your other virtual machines. Use it for machines that are weak on purpose. Bridged puts it directly into your home network. Never use it for a weak machine.' },
      { id: 'safe-3', title: 'Keep your real life out', text: 'No personal files, no real passwords and no online banking inside a hacking machine. Do not share your Windows folders with it.' },
      { id: 'safe-4', title: 'Download only from the official site', text: 'And compare the SHA256 sum when the site offers one. Hacking tools from forums and videos often attack the person who installs them.' },
      { id: 'safe-5', title: 'Snapshot before experiments', text: 'Take one before every new exercise. Going back takes a minute, repairing takes an evening.' }
    ]
  }
];
