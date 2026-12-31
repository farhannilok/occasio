# Occasio

Occasio is an event registration platform for Bangladesh. Schools, clubs and other
organizations run their events on it: guests register online, pay, and receive a
ticket that is scanned at the gate.

Each organization gets its own private address, such as `adsn.occasio.io`, and can
never see another organization's data.

> **Status: early development (`0.1.0`).** Only the parts marked "Ready" below exist.

## Who uses it

| Who                | Where                   | What they do                              |
| ------------------ | ----------------------- | ----------------------------------------- |
| Guests             | `adsn.occasio.io`       | Register, pay, download tickets           |
| Organization staff | `adsn.occasio.io/admin` | Manage events, guests, payments and entry |
| Occasio team       | `admin.occasio.io`      | Manage all organizations                  |
| Visitors           | `occasio.io`            | Learn about the service                   |

## Progress

| Part                              | Location                         | Status |
| --------------------------------- | -------------------------------- | ------ |
| Project tooling and commit checks | root                             | Ready  |
| Shared validation rules           | `packages/contracts`             | Ready  |
| Bangla and English text           | `packages/i18n`                  | Ready  |
| Local database, Redis and storage | `infrastructure/docker`          | Ready  |
| API skeleton                      | `apps/api`                       | Ready  |
| Organization tables and isolation | `apps/api`                       | Ready  |
| Staff login                       | `apps/api`                       | Ready  |
| Guest login                       | `apps/api`                       | Ready  |
| Shared screen components          | `packages/ui`                    | Ready  |
| Organization home and guest login | `apps/tenant-portal`             | Ready  |
| Events and countdown              | `apps/api`, `apps/tenant-portal` | Ready  |
| Staff login and event management  | `apps/tenant-portal`             | Ready  |
| Registration, payment and ticket  | `apps/api`, `apps/tenant-portal` | Ready  |
| Guest profile and private photo   | `apps/api`, `apps/tenant-portal` | Ready  |
| Staff guest list                  | `apps/api`, `apps/tenant-portal` | Ready  |
| Staff dashboard with charts       | `apps/api`, `apps/tenant-portal` | Ready  |
| Entry check at the gate           | `apps/api`, `apps/tenant-portal` | Ready  |
| Staff accounts and permissions    | `apps/api`, `apps/tenant-portal` | Ready  |
| Event banners and posters         | `apps/api`, `apps/tenant-portal` | Ready  |
| Master admin                      | `apps/api`, `apps/master-admin`  | Ready  |
| Public website                    | `apps/marketing`                 | Ready  |
| Sample data for a demo            | `apps/api`                       | Ready  |
| Files to run it on a server       | `infrastructure/docker`          | Ready  |
| Automatic checks on GitHub        | `.github/workflows`              | Ready  |

## Getting started

You need [Node.js](https://nodejs.org) 24 or newer, [pnpm](https://pnpm.io) 12 and
[Docker](https://docs.docker.com/get-docker/).

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm services:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Then open <http://adsn.localhost:3100>. Any number such as `01711223344` can log in, and the
code appears on the screen.

Staff log in at <http://adsn.localhost:3100/admin> with `01700000001` and the `SEED_PASSWORD`
from `apps/api/.env`.

The Occasio team logs in at <http://admin.localhost:3200> with `admin@occasio.test` and the same
password. Outside development there is no such account, and no page to sign up. Add a person, or
give one a new password, on the server itself:

```bash
pnpm platform:admin "Full Name" name@example.com
```

The public website is at <http://localhost:3300>. Set `CONTACT_EMAIL` or `CONTACT_PHONE` in
`apps/marketing/.env.local` to show how to reach the team.

| Command               | What it does                                               |
| --------------------- | ---------------------------------------------------------- |
| `pnpm dev`            | Runs everything and restarts it when a file changes        |
| `pnpm build`          | Builds every package                                       |
| `pnpm test`           | Runs all tests (needs `pnpm services:up`)                  |
| `pnpm typecheck`      | Checks types                                               |
| `pnpm services:up`    | Starts the local database, Redis and file storage          |
| `pnpm services:down`  | Stops them and keeps their data                            |
| `pnpm db:migrate`     | Brings the local database up to date                       |
| `pnpm db:seed`        | Adds the sample organizations `adsn` and `green-school`    |
| `pnpm platform:admin` | Adds someone to the Occasio team, or resets their password |
| `pnpm check`          | Checks formatting, linting and naming                      |
| `pnpm check:fix`      | Fixes what it safely can                                   |

## Rules the project keeps

- **Bangla first.** Bangla is the default language, and English is one tap away.
- **Paid means paid.** Registering only holds a seat. A ticket exists only after the
  server confirms payment.
- **Private by default.** The database itself keeps organizations apart, as well as
  the code.

## More

- [docs/demo.md](docs/demo.md): a ten-minute walk through everything
- [docs/decisions.md](docs/decisions.md): why it is built this way
- [docs/deployment.md](docs/deployment.md): putting the demo online
- [CONTRIBUTING.md](CONTRIBUTING.md): naming, TypeScript, commit and version rules
- [CHANGELOG.md](CHANGELOG.md): what changed in each version
