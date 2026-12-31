# Working on Occasio

## Naming

| What                        | Style         | Example                        |
| --------------------------- | ------------- | ------------------------------ |
| Files and folders           | kebab-case    | `ticket-type-form.tsx`         |
| Variables and functions     | camelCase     | `holdExpiresAt`, `issueTicket` |
| Types, classes, components  | PascalCase    | `TicketView`                   |
| Fixed values                | CONSTANT_CASE | `SEAT_HOLD_MINUTES`            |
| Database tables and columns | snake_case    | `ticket_types.price_paisa`     |

- Put the unit in the name: `pricePaisa`, `expiresInSeconds`.
- Start true/false names with `is`, `has` or `can`.
- Bilingual fields end in `Bn` and `En`: `titleBn`, `titleEn`.
- Comments explain _why_. The code itself should show _what_.

`pnpm check` enforces formatting and the file, function and type naming.
`pnpm check:fix` repairs what it safely can.

## Commits

One commit does one thing and leaves the project working. Messages follow
[Conventional Commits](https://www.conventionalcommits.org):

```text
feat(api): lock login after five wrong attempts
```

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `build`, `chore`.

## Versions

The whole app shares one [semantic version](https://semver.org), recorded in the
root `package.json`, in `CHANGELOG.md`, and as a git tag such as `v0.1.0`.

- **Patch** (`0.1.1`): fixes only.
- **Minor** (`0.2.0`): new features. Before `1.0.0`, also breaking changes.
- **Major** (`1.0.0`): the first production launch, then every breaking change.
