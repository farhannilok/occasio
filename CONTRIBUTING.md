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

## TypeScript

- Write config files in TypeScript wherever the tool supports it.
- Validate all outside data with Zod, and get its type from the schema with
  `z.infer`. Never write the same shape twice.
- Before adding a type, look for one to reuse. Prefer `Pick`, `Omit` or extending
  an existing type over a near-copy.
- Keep types plain. If a type needs a comment to be understood, simplify it.

## Imports

| Importing from              | Write                                           |
| --------------------------- | ----------------------------------------------- |
| The same folder             | `./contact.js`                                  |
| Another folder in this app  | `@/database/client.js`, never `../../`          |
| Another folder in a package | `../locale/read-locale`, packages have no alias |
| Another package             | `@occasio/contracts`, never a path inside it    |

`@/` points to the `src` folder of each app. Next.js understands it by itself. Node
does not, so the API build runs `tsc-alias` to turn it back into a real path.

## Commits

One commit does one thing and leaves the project working. Messages follow
[Conventional Commits](https://www.conventionalcommits.org):

```text
feat(api): lock login after five wrong attempts
```

Allowed types and scopes are listed in `commitlint.config.ts`. The scope is optional.

Git hooks run on every commit, installed automatically by `pnpm install`:

- `pre-commit` rejects staged files that break the Biome rules.
- `commit-msg` rejects messages that break the format above.

## Versions

The whole app shares one [semantic version](https://semver.org), recorded in the
root `package.json`, in `CHANGELOG.md`, and as a git tag such as `v0.1.0`.

- **Patch** (`0.1.1`): fixes only.
- **Minor** (`0.2.0`): new features. Before `1.0.0`, also breaking changes.
- **Major** (`1.0.0`): the first production launch, then every breaking change.

## Screens

- Use the components in `@occasio/ui` before writing a new one.
- A button that sends something gets `isLoading`: it shows a spinner and cannot be pressed
  twice. A page or panel that is loading shows skeletons in the shape of its content.
- New components come from the shadcn/ui docs, with their original sizes and variants.
  Add a variant of our own only when none of theirs fits.
- Use colours by their job, such as `bg-primary` or `text-muted-foreground`, never a
  colour code. The same component then suits every portal.
- `highlight` is for the one most important action on a screen.
- `font-mono` is for ticket codes. Money and Bangla numbers look better without it.
- Keep movement short, and only where it helps someone understand what happened.

## Database

- Reach the database only through `Database`: `forOrganization(id, …)` for guests and
  staff, `forPlatform(…)` for the master admin.
- Every new table needs `isolationPolicies(…)` and its own grants. A test fails if a
  table has no row-level security.
- After changing `schema.ts`, run `pnpm --filter @occasio/api db:generate --name <change>`.
  Never edit a migration that has been committed; add a new one.
