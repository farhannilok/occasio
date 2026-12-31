# Showing the demo

A walk through Occasio in about ten minutes. On your own computer, use the addresses in the
[README](../README.md). On a server, use those in [deployment.md](deployment.md).

On your own computer, sample events are added only to organizations that have none. For fresh ones,
delete **everything** in the local database and pictures, and start again:

```bash
docker compose -f infrastructure/docker/compose.dev.yml down --volumes
pnpm services:up
pnpm db:migrate
pnpm db:seed
```

Sample staff share one password: `SEED_PASSWORD`. All people and numbers are invented.

| Person        | Works for    | Role       | Phone         |
| ------------- | ------------ | ---------- | ------------- |
| Kamal Hossain | ADSN         | Main admin | `01700000001` |
| Shila Akter   | ADSN         | Gate       | `01700000002` |
| Tanvir Rahman | ADSN         | Moderator  | `01700000004` |
| Farida Begum  | Green School | Main admin | `01700000003` |

## 1. A guest gets a ticket, on a phone

1. Open the public website, then ADSN's own site, and the **Grand Reunion**. Point out the
   countdown.
2. Register. Any number such as `01711223344` can log in, and the code appears on the screen.
3. Take two tickets, one with a T-shirt, and pay with the demo payment.
4. The ticket appears with its QR code. Keep it open.

## 2. The organization, on a computer

1. Log in as Kamal at `/admin`. The dashboard shows income, registrations per day, places taken and
   how many T-shirts to order.
2. Open the guest list and find the guest from part 1.
3. Open the event and extend the deadline by an hour. The countdown on the phone changes after a
   reload.
4. Show the staff page, where each person gets only the permissions they need.

## 3. The gate, on another phone

1. Log in as Shila, who sees only the gate.
2. Scan the ticket from part 1 and let the person in.
3. Scan it again. It is refused, because it was used.

Scanning needs a secure address, so it works online and on the computer itself, but not on a phone
that opens your computer's address. There, type the ticket number instead.

## 4. The Occasio team

1. Log in to the master admin. It shows all organizations, but no guest's name or number.
2. Create an organization. Its site opens at once.
3. Suspend it, and reload its site: it is gone. Reactivate it.

## Good to say

- Payment is a demo. No money moves until a payment company is connected.
- The login code is shown on the screen because no SMS service is connected.
