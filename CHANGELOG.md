# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com), and versions
follow [Semantic Versioning](https://semver.org).

## [Unreleased]

### Added

- Monorepo tooling: pnpm workspaces, Turborepo, TypeScript and Biome.
- Git hooks that check code style and commit messages before each commit.
- Shared validation rules for phone numbers, email, login, staff permissions and API errors.
- Bangla and English text, with Bangla digits, lakh grouping, taka amounts and Dhaka time.
- Local Postgres, Redis and file storage, with separate database accounts for each job.
- API skeleton that refuses to start in production while demo shortcuts are on.
- Organization and staff tables, kept apart by row-level security in the database.
- Each organization opens at its own web address. Unknown and suspended ones open nothing.
- Login locks after repeated wrong attempts, for one minute at first and up to a day.
- Passwords that are easy to guess are refused.
- Staff login with phone or email, secure sessions, and sample accounts for development.
- Guest login with a one-time code. The first login creates the account.
- Shared design system: three colour themes, fonts, a first logo and basic components.
- One-time code field with a box for each digit.
- Organization home page and guest login, in Bangla and English.
- Events with ticket types, a registration deadline set by staff, and a log of changes.
- Event pages with a live countdown to the registration deadline.
- Form components, a confirmation dialog and date boxes that always use Dhaka time.
- Staff area at /admin: login, events, tickets, publishing and control of the countdown.
- Organization settings: full and short names, contact details and a logo.
- Collapsible sidebar and a settings page in the staff area.
- Spinners on buttons that send something, and skeletons while pages load.
- Dates are chosen from a calendar, with Bangla names and digits.
- Registration that keeps a place for 15 minutes while the guest pays, and never oversells.
- Demo payments, refused in production, that follow the steps of a real payment company.
- Tickets for up to 10 people in one payment, each with their own name and code.
- Goodies on a ticket type, chosen by the organization, with a size when one is needed.
- The staff's events as a list or a grid. Each device remembers the choice.
- Dark mode for guests and staff. It follows the device until someone chooses.
- Dashboard for each event: income, people per day, places taken, payment methods and goodies to order.
- Banner and poster for each event, a share button, and a picture when a link is shared on social media.
- Master admin at its own address: a separate login for the Occasio team, the list of all organizations, and creating one together with its main admin.
- The Occasio team can suspend an organization and open it again, correct its main admin's details, reset their password, and see totals.
- Public website in Bangla and English: how Occasio works, packages, common questions, and a way to the login of each organization.
- The master admin's database account can count events and registrations, but cannot read guests.
- Staff accounts: add people, choose what each may do, unlock a login, give a new password or switch an account off.
- Staff change their own password. A password chosen by someone else must be replaced at the first login.
- Entry check at the gate: scan or type a ticket, see the photo, let the person in once and hand out goodies.
- A photo on a paid ticket is locked until the event is over or staff remove it.
- Clear messages for a lost connection, a slow answer and a camera that does not work.
- Guest list for staff, with search, sorting, filters for event and payment status, and the details of each guest.
- Guest profile with a private photo, which also appears on the guest's own ticket.
- Each event chooses which details it asks: photo, nickname, email, profession and institute.
- Entry ticket with a QR code, and a version for paper with three to a page, and a list of a guest's tickets.
- A star on the label of every required field.
- Sample events with banners, guests, payments and entries, for development and the demo.
- Files to run everything on one server, with automatic certificates, and a guide for it.
- Automatic checks on GitHub for every change.
- Documents: why it is built this way, and how to show the demo.
