# Why Occasio is built this way

Each decision says what we chose, why, and what it costs us.

## Organizations

**Every organization has its own web address, and the address decides everything.** The
server works out the organization from `adsn.occasio.io`, never from something the visitor
sends. An unknown address and a suspended one get the same answer, so nobody can find our
customers by guessing.

**The database keeps organizations apart, not only our code.** Each table has rules that show
a request only the rows of its own organization (PostgreSQL calls this row-level security).
If a programmer forgets a filter, the page is empty instead of showing someone else's guests.
The cost: every new table needs these rules. A test fails when one is missing.

**Three database accounts, each with only the powers it needs.** One changes tables, one
serves organizations, and one serves the Occasio team. The running system never gets the
first one.

**Only the Occasio team creates organizations.** There is no public sign-up, so nobody can
open a fake school and collect money in its name. The owner gets a password that works once,
and chooses their own at the first login.

**The Occasio team can count guests, but not read them.** Its database account has no access
to names, phone numbers or amounts. A stolen team login therefore exposes far less.

## Login

**Guests log in with a code sent to their phone.** Nobody has to invent and remember a password
for one event. Email will be the second option, once a guest can prove that an address is theirs.

**Staff and the Occasio team use a password.** They log in often, and sending a code each time
costs money. Passwords that are easy to guess are refused.

**Wrong tries lock the login, longer each time.** Five wrong tries lock it for a minute, then
5 minutes, 30 minutes and a day. The lock counts for the person and the place together, so a
stranger cannot easily lock out the real owner.

**The browser holds only a random number.** Everything about a login stays on the server, so it
cannot be edited, and it can be ended at any moment: guests after 30 days, staff after 12
hours, the Occasio team after 4.

## Registration and payment

**Registering is not a ticket.** It holds the seats for 15 minutes. The ticket is made only
after the server confirms the payment, and never because the browser says so.

**Seats are counted in the database, one registration at a time.** Two people can never buy the
last seat, even in the same second.

**Money goes straight to the organization.** Each will use its own merchant account. Occasio
never holds other people's money, which would need a licence and a lot of trust.

**The demo payment follows the steps of a real one.** Connecting a real payment company
replaces one part and leaves the rest. The server refuses to start in production while the
demo payment is on.

**Money is stored in whole paisa.** Decimals cause rounding mistakes.

**The countdown is only a picture.** The server checks the time itself, so changing the clock on
a phone does not help.

## At the gate

**One ticket lets one person in, once.** If the connection drops after the button was pressed,
pressing again confirms the same entry instead of showing a wrong "already entered".

**The QR code is only the ticket's number.** It holds no name or phone number.

## Pictures

**Every picture is drawn again before it is stored.** That makes it small, and removes anything
hidden in it, including where a photo was taken. A guest's photo is private: only that guest
and staff with the right permission can open it.

## Language and design

**Bangla is the main language.** An English text that is missing stops the build, so nobody meets
a half-translated page. Dates and times are always those of Bangladesh.

**Each group has its own colours.** Guests see green, staff see teal and the Occasio team sees
dark violet. People notice at once where they are.

**Components come from shadcn/ui.** They work with a keyboard and a screen reader, and they live
in our own code, so nothing changes without us.

## Code

**One repository for everything.** A change to a rule reaches the API and every website together.
The rules for a phone number are written once, and both sides use them.

**The API is separate from the websites.** A mobile app could use the same one later.
