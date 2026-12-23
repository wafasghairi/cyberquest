/*
  CyberQuest: fictional alerts for the side feed. Pure decoration for atmosphere: none of them are real.
  lvl: info | warn | crit. Hosts and domains are invented; addresses use 203.0.113.x,
  a range reserved for documentation that never belongs to a real machine.
*/
CQ.data.alerts = [
  { lvl: 'info', text: 'User j.okafor signed in from the HQ office (hf-ws-014).' },
  { lvl: 'warn', text: '5 failed logins for account "warehouse-admin" in 2 minutes.' },
  { lvl: 'crit', text: 'Mail filter blocked "invoice.pdf.exe" sent to accounts@halcyon-freight.example.' },
  { lvl: 'info', text: 'Antivirus definitions updated on 212 workstations.' },
  { lvl: 'warn', text: 'Laptop hf-lt-077 has not installed updates for 45 days.' },
  { lvl: 'warn', text: 'Unusual login time: m.rossi signed in at 03:12.' },
  { lvl: 'info', text: 'Nightly backup of the shipping database completed.' },
  { lvl: 'crit', text: 'Staff reported a phishing email: fake "parcel delayed" message with a link.' },
  { lvl: 'info', text: 'Firewall blocked a port scan from 203.0.113.45.' },
  { lvl: 'warn', text: 'USB storage device plugged into reception PC hf-ws-002.' },
  { lvl: 'info', text: 'Password changed for account d.haddad (self-service).' },
  { lvl: 'crit', text: 'Macro-enabled file "budget.xlsm" quarantined on hf-ws-031.' },
  { lvl: 'info', text: 'MFA enrolment completed for 14 new accounts.' },
  { lvl: 'warn', text: 'Login from a new country for account s.ng: verification requested.' },
  { lvl: 'info', text: 'Tracking server hf-track-01 health check: OK.' },
  { lvl: 'warn', text: 'Large file transfer (4.2 GB) from hf-ws-019 to an external address.' },
  { lvl: 'info', text: 'Security awareness quiz completed by the warehouse team.' },
  { lvl: 'crit', text: 'Blocked sign-in attempt to the admin panel from 203.0.113.200.' }
];
