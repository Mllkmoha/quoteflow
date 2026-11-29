export type FollowUpStatus = "Overdue" | "Due today" | "Upcoming";

export function getFollowUpStatus(dueAt: string, now = new Date()): FollowUpStatus {
  const dueDate = new Date(dueAt);

  if (dueDate.getTime() < now.getTime()) {
    return "Overdue";
  }

  const berlinDate = (date: Date) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Berlin",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  };

  return berlinDate(dueDate) === berlinDate(now) ? "Due today" : "Upcoming";
}

export type FollowUpPriority = "High" | "Normal" | "Low";

export type FollowUpTask = {
  id: string;
  leadId: string;
  title: string;
  description: string;
  dueAt: string;
  priority: FollowUpPriority;
};

export const demoFollowUps: FollowUpTask[] = [
  {
    id: "FU-1001",
    leadId: "LD-1007",
    title: "Confirm roof orientation and shading",
    description:
      "Collect the details needed for an accurate system estimate.",
    dueAt: "2026-11-26T15:00:00+01:00",
    priority: "High",
  },
  {
    id: "FU-1002",
    leadId: "LD-1007",
    title: "Prepare preliminary system estimate",
    description:
      "Review the customer's annual consumption and prepare an initial estimate.",
    dueAt: "2026-11-27T16:00:00+01:00",
    priority: "Normal",
  },

  {
    id: "FU-1003",
    leadId: "LD-1008",
    title: "Schedule initial consultation",
    description: "Contact the customer to understand their property and installation requirements.",
    dueAt: "2026-11-28T10:00:00+01:00",
    priority: "High",
  },
  {
    id: "FU-1004",
    leadId: "LD-1006",
    title: "Request recent electricity bill",
    description: "Ask for a recent bill to validate annual consumption before preparing the estimate.",
    dueAt: "2026-11-28T14:30:00+01:00",
    priority: "Normal",
  },
  {
    id: "FU-1005",
    leadId: "LD-1005",
    title: "Send missing property details reminder",
    description: "Follow up on the additional information required to assess the installation.",
    dueAt: "2026-11-27T17:00:00+01:00",
    priority: "High",
  },
  {
    id: "FU-1006",
    leadId: "LD-1004",
    title: "Follow up on solar proposal",
    description: "Check whether the customer has reviewed the proposal and answer outstanding questions.",
    dueAt: "2026-12-01T11:00:00+01:00",
    priority: "High",
  },
  {
    id: "FU-1007",
    leadId: "LD-1002",
    title: "Review new quote request",
    description: "Check the submitted information and prepare the first customer response.",
    dueAt: "2026-11-29T09:30:00+01:00",
    priority: "Normal",
  },
  {
    id: "FU-1008",
    leadId: "LD-1001",
    title: "Arrange follow-up call",
    description: "Agree on a suitable time to discuss the customer's solar installation options.",
    dueAt: "2026-11-30T13:00:00+01:00",
    priority: "Low",
  },
];
