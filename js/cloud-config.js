/* CyberQuest: online accounts (Supabase). SETUP-ACCOUNTS.md shows where to find these two values.

   url: your project URL, like https://abcdefghijklmno.supabase.co
   key: your project's PUBLISHABLE key (starts with sb_publishable_) or its older "anon" key.

   Both values are meant to be public: anyone can see them in the page. The database rules
   (Row Level Security, in SETUP-ACCOUNTS.md) are what keep every player's save private.
   NEVER put the "secret" or "service_role" key here: that one can read and change everything.

   Leave both empty to play without accounts (progress stays in this browser only). */
CQ.cloudConfig = {
  url: 'https://gymlsbgisjalmznbnpxp.supabase.co',
  key: 'sb_publishable_w29JdjE5G3y_4G3TF3_opw_eLaQJs4n'
};
