export type LeadStatus =
  | "New"
  | "Contacted"
  | "Qualified"
  | "Proposal sent"
  | "Needs info"
  | "Won";

export type Lead = {
  id: string;
  name: string;
  email: string;
  city: string;
  postcode: string;
  consumption: string;
  status: LeadStatus;
  createdAt: string;
};

export const demoLeads: Lead[] = [
  {
    id: "LD-1008",
    name: "Mia Schneider",
    email: "mia.schneider@example.com",
    city: "Hamburg",
    postcode: "20095",
    consumption: "4,200 kWh",
    status: "New",
    createdAt: "26 Nov 2026",
  },
  {
    id: "LD-1007",
    name: "Felix Wagner",
    email: "felix.wagner@example.com",
    city: "Berlin",
    postcode: "10115",
    consumption: "5,100 kWh",
    status: "Qualified",
    createdAt: "25 Nov 2026",
  },
  {
    id: "LD-1006",
    name: "Clara Fischer",
    email: "clara.fischer@example.com",
    city: "Munich",
    postcode: "80331",
    consumption: "3,800 kWh",
    status: "Contacted",
    createdAt: "25 Nov 2026",
  },
  {
    id: "LD-1005",
    name: "Jonas Becker",
    email: "jonas.becker@example.com",
    city: "Frankfurt",
    postcode: "60311",
    consumption: "6,300 kWh",
    status: "Needs info",
    createdAt: "24 Nov 2026",
  },
  {
    id: "LD-1004",
    name: "Emma Hoffmann",
    email: "emma.hoffmann@example.com",
    city: "Cologne",
    postcode: "50667",
    consumption: "4,700 kWh",
    status: "Proposal sent",
    createdAt: "23 Nov 2026",
  },
  {
    id: "LD-1003",
    name: "Leon Weber",
    email: "leon.weber@example.com",
    city: "Stuttgart",
    postcode: "70173",
    consumption: "5,600 kWh",
    status: "Won",
    createdAt: "22 Nov 2026",
  },
  {
    id: "LD-1002",
    name: "Anna Fischer",
    email: "anna.fischer@example.com",
    city: "Düsseldorf",
    postcode: "40213",
    consumption: "3,900 kWh",
    status: "New",
    createdAt: "21 Nov 2026",
  },
  {
    id: "LD-1001",
    name: "Paul Schneider",
    email: "paul.schneider@example.com",
    city: "Leipzig",
    postcode: "04109",
    consumption: "4,500 kWh",
    status: "Contacted",
    createdAt: "20 Nov 2026",
  },
];
