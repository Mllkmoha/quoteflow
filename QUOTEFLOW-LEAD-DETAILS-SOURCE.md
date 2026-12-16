# QuoteFlow Lead Details — GitHub source adaptation

This patch replaces the Lead Details presentation with a responsive, record-first CRM workspace. It uses QuoteFlow's existing Prisma query and existing Server Actions for lead/task status changes.

## Upstream projects inspected

### shadcn/ui
- Repository: https://github.com/shadcn-ui/ui
- Stars observed: approximately 130.5k on 13 December 2026.
- License: MIT (`THIRD_PARTY_LICENSES/shadcn-ui-MIT.txt`).
- Source inspected and adapted: `apps/v4/registry/new-york-v4/ui/card.tsx`.
- Source URL: https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/card.tsx
- Adaptation: card composition, consistent card headers/content, subtle border/shadow hierarchy and accessible section structure, rewritten to use QuoteFlow's existing CSS tokens and no new UI dependencies.

### Mantine
- Repository: https://github.com/mantinedev/mantine
- Stars observed: approximately 32.1k on 14 December 2026.
- License: MIT (`THIRD_PARTY_LICENSES/mantine-MIT.txt`).
- Source inspected: `packages/@mantine/core/src/components/Timeline/Timeline.tsx` and `packages/@docs/demos/src/demos/core/Timeline/_base.tsx`.
- Source URLs:
  - https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Timeline/Timeline.tsx
  - https://github.com/mantinedev/mantine/blob/master/packages/@docs/demos/src/demos/core/Timeline/_base.tsx
- Adaptation: vertical event rail, markers, ordered chronology and compact event metadata, implemented with QuoteFlow's existing Tailwind tokens and lucide-react.

### Twenty CRM (UX reference only)
- Repository: https://github.com/twentyhq/twenty
- Used only as a high-level reference for record-centric CRM hierarchy and opportunity workflows. No Twenty source code is copied because most of the application is AGPL-3.0 and some parts are separately licensed.

## Included UX

- Customer identity header with email, phone, location, record reference and timestamps.
- Customer/property profile, energy consumption and monthly bill panels.
- Real activity timeline from `getLeadDetails()`; no synthetic activities are generated.
- Opportunity stage rail and editable status control using the existing `updateLeadStatus` Server Action.
- Follow-up task list using the existing `updateFollowUpTaskStatus` Server Action, with real due dates, assignee names, completion state and overdue indicators.
- Responsive two-column desktop layout and stacked mobile layout.
- No database schema, migration, dependency, authentication or backend query changes.

## Files

- Replaces `src/app/leads/[id]/page.tsx`.
- Adds `src/components/leads/lead-details-experience.tsx`.
- Adds the two MIT license texts under `THIRD_PARTY_LICENSES/`.

## Assumptions

This patch targets the QuoteFlow shape returned by `getLeadDetails()` in `src/lib/leads/queries.ts` and the existing Server Actions exported by `src/app/leads/[id]/actions.ts`:
- `updateLeadStatus(leadId, nextStatus)`
- `updateFollowUpTaskStatus(leadId, taskId, nextStatus)`

The installer does not change these files. If the local action signatures or query result have been changed since the existing QuoteFlow integration, review the TypeScript check output before using the page.

## Install and rollback

Run `bash install.sh` from the extracted patch directory. The installer creates a timestamped backup under `$HOME/quoteflow-lead-details-backup-*`, copies only the two application files, and places the source attribution and license files into the project.

No dependency installation, database operation, commit or push is performed.
