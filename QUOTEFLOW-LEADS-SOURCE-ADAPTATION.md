# QuoteFlow Leads UI — shadcn/ui source adaptation

This patch replaces the previous Leads screen with a pipeline-first CRM workspace. It adapts the official MIT-licensed shadcn/ui table primitive and data-table composition pattern to QuoteFlow's existing server-driven leads implementation.

## Upstream source

- Repository: https://github.com/shadcn-ui/ui
- Stars observed: approximately 130,000 on 14 December 2026.
- License: MIT (`THIRD_PARTY_LICENSES/shadcn-ui-MIT.txt`).
- Exact source files inspected and adapted:
  - `apps/v4/registry/new-york-v4/ui/table.tsx`
  - `apps/v4/app/(app)/examples/tasks/components/data-table.tsx`
- Upstream component source:
  https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/table.tsx
- Upstream data table example:
  https://github.com/shadcn-ui/ui/blob/main/apps/v4/app/(app)/examples/tasks/components/data-table.tsx

Twenty CRM was used only as a high-level CRM UX reference. No Twenty application code is copied because most of its application is AGPL-3.0 and some parts are commercial licensed.

## UI direction

- Compact CRM workspace header with a real quote-form destination.
- Pipeline distribution strip built from real status counts.
- Persistent stage navigation on desktop; horizontally scrollable stage navigation on mobile.
- Record-first table with clear customer, location, annual usage, stage and date columns.
- Search, server-side sorting, status filters and pagination preserve URL state.
- Separate compact mobile cards, not a horizontally clipped desktop table.
- No demo data, fake bulk actions or invented actions.

## QuoteFlow integration

Only these files are replaced or added:
- `src/components/leads/leads-client.tsx`
- `src/components/leads/lead-table-primitives.tsx`

The patch expects the existing `@tanstack/react-table` dependency installed by the previous adaptation and QuoteFlow's existing `getLeadsPage` result shape. It does not modify the database, server queries, auth, package manifests or migrations.

No commit or push is performed by the installer.
