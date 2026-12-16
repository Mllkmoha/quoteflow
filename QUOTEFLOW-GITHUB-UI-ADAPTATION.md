# QuoteFlow Leads UI — GitHub-source adaptation

This patch upgrades the Leads page using real, inspected source patterns from popular open-source GitHub projects. It is adapted for QuoteFlow's existing Next.js App Router, React, Tailwind CSS v4, Prisma query layer, and solar-lead data model.

## Repositories used

1. **Kiranism/next-shadcn-dashboard-starter** — MIT. Its Next.js 16 / React 19 / Tailwind v4 stack matches QuoteFlow. Adapted patterns: the table feature setup, `useTable`-based table composition, server/manual sorting state, reusable sort headers, and typed record columns.
   - https://github.com/Kiranism/next-shadcn-dashboard-starter
   - Adapted source: `src/hooks/use-data-table.ts`, `src/features/users/components/users-table/index.tsx`, `src/features/users/components/users-table/columns.tsx`, `src/components/data-table/data-table-column-header.tsx`
2. **shadcn-ui/ui** — MIT. Adapted the official data-table rendering pattern using `useTable`, header groups, `FlexRender`, row models, and empty states.
   - https://github.com/shadcn-ui/ui
   - Adapted source: `apps/v4/app/(app)/examples/tasks/components/data-table.tsx`
3. **TanStack/table** — MIT. Used as the table engine through `@tanstack/react-table`.
   - https://github.com/TanStack/table

Twenty CRM was reviewed for CRM interaction patterns, but its main app is AGPL-3.0 and some files are commercially licensed. No Twenty application code is included in this patch.

## What changed

- `src/components/leads/leads-client.tsx`: uses TanStack Table v9 for typed column definitions, reusable sort headers, server-backed sorting state, and table rendering. Keeps search/status filtering and pagination in QuoteFlow's existing URL/server flow. Adds mobile lead cards.
- `src/app/leads/page.tsx`: reads the safe sort query parameters and passes them to the existing server query.
- `src/lib/leads/queries.ts`: validates sort fields against an allow-list and translates them to Prisma `orderBy` fields. Search, status filters, authentication, page size, and lead details are preserved.

## Dependency

The patch needs `@tanstack/react-table` `^9.3.1`, matching the version used by the inspected Kiranism starter. No shadcn component set, Clerk, React Query, or other starter dependencies are copied into QuoteFlow.

## License and attribution

The adapted starter patterns are covered by the MIT licenses included in `THIRD_PARTY_LICENSES/`. Keep those notices if you keep the adapted source. The TanStack Table package is installed as a dependency and retains its own package license.

## Safety notes

- No database schema or migrations are changed.
- No lead records are mutated by sorting or filtering.
- User-provided sort values are allow-listed before they reach Prisma.
- No commit or push is performed by the patch installer.
