/* World 6, Mission 3: Who May See This? */
(() => {
  const R = String.raw;
  const DB = R`"""The data of the parcel app."""
PARCELS = {
    1001: {"id": 1001, "owner": "ann", "driver": "dan", "address": "Rose Street 4", "status": "on the way", "price": 12},
    1002: {"id": 1002, "owner": "bo", "driver": "eve", "address": "Hill Road 9", "status": "delivered", "price": 30},
}
class Denied(Exception):
    pass
`;
  CQ.addMission({
    id: 'w6-m3', world: 6, code: 'M3', level: 'Medium code', title: 'Who May See This?', xp: 360, minutes: 55,
    briefing: { from: 'Ops Lead Sam', lines: [
      'The most common serious weakness of web applications is not a clever trick. The server simply forgets to ask: may THIS person do THIS?',
      'OWASP, a well known non-profit for web security, puts [[broken-access-control|broken access control]] at the top of its list.',
      'You found the problem on paper in Think Like Both: /parcel/1001 also works with 1002. Now you write the code that stops it.',
      'One rule for today: everything that comes from the browser can be changed by the visitor.'
    ] },
    steps: [{ type: 'code', lang: 'python', title: 'The server decides', intro: 'user is a dictionary such as {"name": "ann", "role": "customer"}. It comes from the login on the server, so you may trust it. Roles: customer, driver, office.', files: { 'shop.py': DB }, tasks: [
      { title: 'My parcels only', text: 'Write `get_parcel(user, parcel_id)`. Customers get only their own parcels, drivers only those of their tour, office gets all. In every other case, also if the parcel does not exist, raise `Denied` with the same text "not found".', learn: 'Test on the server, at every single request. Why the same text? If "forbidden" and "not found" differ, a stranger can find out which numbers exist.',
        start: 'from shop import PARCELS, Denied\n\ndef get_parcel(user, parcel_id):\n    return PARCELS[parcel_id]\n\nprint(get_parcel({"name": "ann", "role": "customer"}, 1001))\n', tests: R`from shop import PARCELS, Denied
f = need("get_parcel")
u = lambda n, r: {"name": n, "role": r}
for who, i in ((u("ann", "customer"), 1001), (u("dan", "driver"), 1001), (u("x", "office"), 1002)):
    check(f(who, i)["id"] == i, f"{who['name']} ({who['role']}) must be able to see {i}.")
texts = set()
for who, i in ((u("ann", "customer"), 1002), (u("dan", "driver"), 1002), (u("dan", "customer"), 1001), (u("ann", "driver"), 1001), (u("ann", "guest"), 1001), (u("ann", "customer"), 9999), (u("x", "office"), 9999)):
    try:
        f(who, i)
    except Exception as e:
        check(type(e).__name__ == "Denied", f"Raise Denied, not {type(e).__name__}.")
        texts.add(str(e))
        continue
    check(False, f"{who['name']} ({who['role']}) could see parcel {i}.")
check(texts == {"not found"}, "The text must always be exactly: not found")`,
        solution: 'from shop import PARCELS, Denied\n\ndef get_parcel(user, parcel_id):\n    p = PARCELS.get(parcel_id)\n    allowed = p and (\n        user["role"] == "office"\n        or (user["role"] == "customer" and p["owner"] == user["name"])\n        or (user["role"] == "driver" and p["driver"] == user["name"])\n    )\n    if not allowed:\n        raise Denied("not found")\n    return p\n\nprint(get_parcel({"name": "ann", "role": "customer"}, 1001))\n', why: 'Default deny again: you list who may, and everything else falls through to the refusal. An unknown role like "guest" gets nothing.', hints: ['PARCELS.get(id) gives None for unknown numbers. Then build one condition with or.', '`user["role"] == "customer" and p["owner"] == user["name"]`'] },
      { title: 'Show only what is needed', text: 'Write `view(user, parcel)` that returns a NEW dictionary. Customer: id, address, status, price. Driver: id, address, status. Office: everything.', learn: 'Hidden fields in the page are not hidden: a visitor sees the complete answer of the server. So do not send them at all. `{k: parcel[k] for k in names}` builds a smaller dictionary.',
        start: 'def view(user, parcel):\n    return parcel\n', tests: R`from shop import PARCELS
f = need("view")
p = PARCELS[1001]
check(f({"name": "a", "role": "customer"}, p) == {k: p[k] for k in ("id", "address", "status", "price")}, "A customer should get exactly id, address, status and price.")
check(f({"name": "a", "role": "driver"}, p) == {k: p[k] for k in ("id", "address", "status")}, "A driver should get exactly id, address and status.")
check(f({"name": "a", "role": "office"}, p) == p, "Office should get everything.")
check(f({"name": "a", "role": "office"}, p) is not p, "Return a copy, or later changes would hit the real data.")
check(f({"name": "a", "role": "other"}, p) == {}, "An unknown role should get nothing.")`,
        solution: 'FIELDS = {\n    "customer": ("id", "address", "status", "price"),\n    "driver": ("id", "address", "status"),\n    "office": ("id", "owner", "driver", "address", "status", "price"),\n}\n\ndef view(user, parcel):\n    return {k: parcel[k] for k in FIELDS.get(user["role"], ())}\n', why: 'A table instead of many ifs: everybody can check it, also people who do not program. Data that never leaves the server cannot leak from the browser.', hints: ['Make a dictionary: role -> names of the allowed fields.', '`{k: parcel[k] for k in FIELDS.get(user["role"], ())}`'] },
      { title: 'Change only what is allowed', text: 'Write `update(user, parcel, changes)`. Customers may change only `address`, and only while the status is not "delivered". Drivers may change only `status`. Office may change address, status and driver. If ANY change is not allowed, raise Denied and change nothing at all.', learn: 'A visitor can add fields to a request that the page never showed, for example a price. This is called [[mass-assignment|mass assignment]]. `set(changes) <= {"address"}` is True if all names are on the list.', award: 'CQ{ask_every_single_time}',
        start: 'from shop import Denied\n\ndef update(user, parcel, changes):\n    parcel.update(changes)\n', tests: R`from shop import Denied
f = need("update")
base = {"id": 1, "owner": "ann", "driver": "dan", "address": "A", "status": "on the way", "price": 12}
def go(role, changes, **more):
    p = {**base, **more}; before = dict(p)
    try:
        f({"name": "ann", "role": role}, p, changes)
        return "ok", p
    except Denied:
        check(p == before, f"The change was refused, but a part of it was already saved: {p}. Check first, then change.")
        return "no", p
check(go("customer", {"address": "B"})[1]["address"] == "B", "A customer may change the address.")
check(go("driver", {"status": "delivered"})[1]["status"] == "delivered", "A driver may change the status.")
check(go("office", {"driver": "eve", "address": "C"})[1]["driver"] == "eve", "Office may change the driver.")
for role, ch, more in (("customer", {"price": 0}, {}), ("customer", {"address": "B", "price": 0}, {}), ("customer", {"address": "B"}, {"status": "delivered"}), ("driver", {"address": "X"}, {}), ("office", {"price": 1}, {}), ("office", {"owner": "me"}, {}), ("guest", {"address": "B"}, {})):
    check(go(role, ch, **more)[0] == "no", f"{role} was able to change {ch} {more or ''}.")`,
        solution: 'from shop import Denied\n\nMAY = {"customer": {"address"}, "driver": {"status"}, "office": {"address", "status", "driver"}}\n\ndef update(user, parcel, changes):\n    if not set(changes) <= MAY.get(user["role"], set()):\n        raise Denied("not allowed")\n    if user["role"] == "customer" and parcel["status"] == "delivered":\n        raise Denied("not allowed")\n    parcel.update(changes)\n', why: 'All checks first, then the change: all or nothing. The allow list per role stops fields that nobody thought of.', hints: ['A dictionary role -> set of allowed names. Test the whole set before parcel.update.', '`if not set(changes) <= MAY.get(user["role"], set()):`'] }
    ] },
    { type: 'choice', title: 'Think like a reviewer', intro: 'Two more parts of the app.', questions: [
      { q: 'The id of a parcel becomes a long random text instead of 1001. Is the ownership check still needed?', options: [{ text: 'Yes. Random ids are hard to guess, but links get shared, logged and leaked.', correct: true, why: 'Correct. A random id is a nice extra layer, never the lock itself.' }, { text: 'No. Nobody can guess such an id.', why: 'Guessing is not needed if somebody forwards the link.' }, { text: 'Only for customers with a password.', why: 'No. The check belongs to every request.' }] },
      { q: 'How do you make sure that no new page forgets the check?', options: [{ text: 'Write a note about it in the manual.', why: 'People forget notes.' }, { text: 'One central place that every request passes, and tests that log in as the wrong user.', correct: true, why: 'Correct. Such a test, "ann tries to open the parcel of bo", costs five lines and runs before each release.' }, { text: 'Hide the links to pages that are not allowed.', why: 'Good for comfort, useless as protection.' }] }
    ], hints: ['What happens if a link is forwarded?', 'Machines do not forget.'] }],
    real: { guide: 'safe', text: 'Read "Broken Access Control" in the OWASP Top 10 (owasp.org/Top10). The Web Security Academy has free, legal practice labs on this topic.' },
    debrief: { defended: ['Each request to the parcel app now answers the question "may this person do this?".'], learned: ['Check ownership and role on the server, every time.', 'Send only the fields that are needed.', 'Allow lists for changes, all or nothing.', 'Automatic tests with the wrong user keep the door closed.'] }
  });
})();
