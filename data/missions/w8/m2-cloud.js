/* World 8, Mission 2: Up in the Cloud */
(() => {
  const R = String.raw;
  const POL = R`"""Settings of Halcyon's cloud account, as a list of dictionaries."""
BUCKETS = [
    {"name": "hf-website-assets", "public": True, "purpose": "pictures of the website"},
    {"name": "hf-customer-exports", "public": True, "purpose": "daily export of customers"},
    {"name": "hf-backups", "public": False, "purpose": "database backups"},
]
POLICIES = {
    "web-app": [{"action": "s3:GetObject", "resource": "hf-website-assets/*"}],
    "intern": [{"action": "*", "resource": "*"}],
    "backup-job": [{"action": "s3:PutObject", "resource": "hf-backups/*"}, {"action": "s3:*", "resource": "*"}],
    "reports": [{"action": "s3:GetObject", "resource": "hf-customer-exports/*"}],
}
`;
  CQ.addMission({
    id: 'w8-m2', world: 8, code: 'M2', level: 'Medium code', title: 'Up in the Cloud', xp: 380, minutes: 50,
    briefing: { from: 'Ops Lead Sam', lines: [
      'Halcyon moves its storage to the cloud. The servers are someone else\'s, but the settings are ours.',
      'This is the [[shared-responsibility|shared responsibility model]]: the provider protects the buildings and machines, the customer protects accounts, data and settings.',
      'Most cloud leaks are not hacks. They are public storage and accounts with far too many rights.',
      'Write a small checker for our cloud settings. The account is a [[simulation]]; the mistakes are the classic real ones.'
    ] },
    steps: [{ type: 'code', lang: 'python', title: 'A cloud auditor', intro: 'cloud.py holds the settings. Read it first.', files: { 'cloud.py': POL }, tasks: [
      { title: 'Public by mistake', text: 'Write `public_risks(buckets)`: return the names of public buckets whose purpose does NOT contain the word "website". Public website pictures are fine; anything else public is a finding.', learn: 'A bucket is a storage container. In many real leaks, a bucket with customer data was simply set to public. Loop, test `b["public"]`, and test the purpose.',
        start: 'from cloud import BUCKETS\n\ndef public_risks(buckets):\n    return []\n\nprint(public_risks(BUCKETS))\n', tests: R`from cloud import BUCKETS
f = need("public_risks")
check(f(BUCKETS) == ["hf-customer-exports"], f"Expected ['hf-customer-exports'], got {f(BUCKETS)}.")
check(f([{"name": "a", "public": False, "purpose": "x"}]) == [], "Private buckets are fine.")
check(f([{"name": "b", "public": True, "purpose": "Website fonts"}]) == [], "Website content may be public; compare without caring about capital letters.")`,
        solution: 'from cloud import BUCKETS\n\ndef public_risks(buckets):\n    return [b["name"] for b in buckets if b["public"] and "website" not in b["purpose"].lower()]\n\nprint(public_risks(BUCKETS))\n', why: 'The daily customer export was readable for the whole internet. Such buckets are found by robots that search for them all the time.', hints: ['A list comprehension with two conditions.', '`"website" not in b["purpose"].lower()`'] },
      { title: 'Too many rights', text: 'Write `too_powerful(policies)`: return the sorted names of roles that have any rule where the action is "*" or ends with ":*" AND the resource is "*". These are admin rights.', learn: 'In cloud [[iam|IAM]], a role has a list of rules: which actions on which resources. A star means everything. Least privilege again: the backup job needs to write backups, not to delete the website.', award: 'CQ{the_cloud_is_someone_elses_computer}',
        start: 'from cloud import POLICIES\n\ndef too_powerful(policies):\n    return []\n\nprint(too_powerful(POLICIES))\n', tests: R`from cloud import POLICIES
f = need("too_powerful")
check(f(POLICIES) == ["backup-job", "intern"], f"Expected ['backup-job', 'intern'], got {f(POLICIES)}.")
check(f({"x": [{"action": "s3:*", "resource": "hf-backups/*"}]}) == [], "s3:* on ONE bucket is wide, but not admin on everything.")
check(f({"y": [{"action": "ec2:*", "resource": "*"}]}) == ["y"], "Every service:* on all resources counts.")`,
        solution: 'from cloud import POLICIES\n\ndef too_powerful(policies):\n    bad = []\n    for role, rules in policies.items():\n        for r in rules:\n            if (r["action"] == "*" or r["action"].endswith(":*")) and r["resource"] == "*":\n                bad.append(role)\n                break\n    return sorted(bad)\n\nprint(too_powerful(POLICIES))\n', why: 'An intern with full admin rights, and a backup job that could delete everything. A stolen key of either would be a disaster. Tools that check this automatically are a big part of cloud security work.', hints: ['Loop over roles, then over rules; break after the first bad rule.', '`(r["action"] == "*" or r["action"].endswith(":*")) and r["resource"] == "*"`'] }
    ] }],
    real: { guide: 'safe', text: 'AWS, Azure and Google Cloud offer free tiers and free training. Learn their identity systems first. Never put real access keys in code or on GitHub: robots scan for them within minutes. Check current free-tier rules on the official sites.' },
    debrief: { defended: ['The customer export is private again, and two roles lost their admin rights.'], learned: ['Shared responsibility: the provider secures the cloud, you secure what you put in it.', 'Public storage and too many rights cause most cloud leaks.', 'IAM is least privilege for machines.', 'Never put cloud keys in code.'] }
  });
})();
