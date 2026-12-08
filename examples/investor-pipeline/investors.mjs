// The investor pipeline example's data: 17 made-up investors at made-up firms, with what happened and what is next.
// Every name, firm and address is invented. Days are counted back from today, so the board always looks current.
//
// It feeds two things:
//   - the preview, which sets the board up and loads it through the skill's own Requests, as an assistant would;
//   - crm-export/*.csv, a mock CRM export made from it with `node examples/investor-pipeline/investors.mjs`,
//     which is what the walkthrough hands to the assistant.

export const STAGES = [
  { stage_key: "researching", name: "Researching", kind: "open" },
  { stage_key: "contacted", name: "Contacted", kind: "open" },
  { stage_key: "meeting", name: "Meeting", kind: "open" },
  { stage_key: "diligence", name: "Diligence", kind: "open" },
  { stage_key: "committed", name: "Committed", kind: "won" },
  { stage_key: "passed", name: "Passed", kind: "lost" },
];

// stage, days in that stage, days since first added, cheque size
export const INVESTORS = [
  { name: "Amara Okafor", firm: "Fernhollow Capital", stage: "researching", inStage: 2, age: 2, amount: 250000, labels: ["Seed"], email: "amara@fernhollow.example", website: "https://fernhollow.example" },
  { name: "Jonas Weber", firm: "Blue Ladder Ventures", stage: "researching", inStage: 6, age: 6, amount: 500000, labels: ["Seed", "Fintech"], email: "jonas@blueladder.example", website: "https://blueladder.example" },
  { name: "Mei Tanaka", firm: "Saltmarsh Seed", stage: "researching", inStage: 1, age: 1, amount: 150000, labels: ["Angel"], website: "https://saltmarsh.example" },
  { name: "Hannah Lindqvist", firm: "Pinecone Partners", stage: "contacted", inStage: 4, age: 11, amount: 400000, labels: ["Warm intro"], email: "hannah@pinecone.example", website: "https://pinecone.example" },
  { name: "Priya Raman", firm: "Lanternfish Ventures", stage: "contacted", inStage: 9, age: 15, amount: 750000, labels: ["Lead"], email: "priya@lanternfish.example", website: "https://lanternfish.example" },
  { name: "Daniel Osei", firm: "Driftwood Fund", stage: "contacted", inStage: 12, age: 20, amount: 300000, labels: [], email: "daniel@driftwood.example" },
  { name: "Tomás Rivera", firm: "Copper Kettle Angels", stage: "contacted", inStage: 16, age: 23, amount: 100000, labels: ["Angel"], email: "tomas@copperkettle.example" },
  { name: "Sofia Marin", firm: "Halfmoon Capital", stage: "meeting", inStage: 5, age: 26, amount: 600000, labels: ["Lead"], email: "sofia@halfmoon.example", website: "https://halfmoon.example" },
  { name: "Lucas Brandt", firm: "Kestrel Row Ventures", stage: "meeting", inStage: 8, age: 30, amount: 350000, labels: [], email: "lucas@kestrelrow.example", website: "https://kestrelrow.example" },
  { name: "Noor Haddad", firm: "Juniper Street Angels", stage: "meeting", inStage: 21, age: 41, amount: 75000, labels: ["Angel"], email: "noor@juniperstreet.example" },
  { name: "Elena Petrova", firm: "Ironbridge Seed", stage: "diligence", inStage: 3, age: 38, amount: 500000, labels: ["Lead", "Warm intro"], email: "elena@ironbridge.example", website: "https://ironbridge.example" },
  { name: "Kwame Mensah", firm: "Tallgrass Ventures", stage: "diligence", inStage: 10, age: 47, amount: 250000, labels: [], email: "kwame@tallgrass.example", website: "https://tallgrass.example" },
  { name: "Ingrid Solberg", firm: "Northwater Angels", stage: "committed", inStage: 6, age: 52, amount: 200000, labels: ["Angel"], email: "ingrid@northwater.example" },
  { name: "Rafael Costa", firm: "Sidecar Syndicate", stage: "committed", inStage: 13, age: 60, amount: 125000, labels: [], email: "rafael@sidecar.example", website: "https://sidecar.example" },
  { name: "Olivia Chen", firm: "Greyfinch Capital", stage: "passed", inStage: 7, age: 28, amount: 400000, labels: [], email: "olivia@greyfinch.example", lostReason: "Too early for their fund" },
  { name: "Marcus Hale", firm: "Stonepath Ventures", stage: "passed", inStage: 15, age: 44, amount: 300000, labels: [], email: "marcus@stonepath.example", lostReason: "Not investing in this category" },
  { name: "Yuki Sato", firm: "Ember and Oak", stage: "passed", inStage: 19, age: 66, amount: 500000, labels: ["Lead"], email: "yuki@emberandoak.example", lostReason: "Chose a competing deal" },
];

// What happened (daysAgo) and what is next (dueIn; negative is overdue).
export const ACTIVITIES = [
  { name: "Hannah Lindqvist", kind: "email", body: "Intro from Ingrid; sent the one-pager and a short demo video.", daysAgo: 4 },
  { name: "Hannah Lindqvist", kind: "call", body: "Intro call to walk through the product", dueIn: 1 },
  { name: "Priya Raman", kind: "email", body: "Sent deck. She asked about retention by cohort.", daysAgo: 9 },
  { name: "Priya Raman", kind: "email", body: "Follow up with the retention chart she asked for", dueIn: 2 },
  { name: "Daniel Osei", kind: "email", body: "Cold email with the deck.", daysAgo: 12 },
  { name: "Daniel Osei", kind: "email", body: "Second follow-up, shorter, with the new customer logo", dueIn: -3 },
  { name: "Tomás Rivera", kind: "note", body: "Met at the founders dinner. Angel cheques only, moves fast when interested.", daysAgo: 16 },
  { name: "Sofia Marin", kind: "call", body: "Good first call. Wants to see the product live and meet a customer.", daysAgo: 5 },
  { name: "Sofia Marin", kind: "meeting", body: "Product walkthrough with her partner", dueIn: 0 },
  { name: "Lucas Brandt", kind: "note", body: "Cares most about how fast a new customer gets to a first working app.", daysAgo: 8 },
  { name: "Lucas Brandt", kind: "meeting", body: "Partner meeting at their office", dueIn: 4 },
  { name: "Noor Haddad", kind: "meeting", body: "Coffee. Interested but waiting to see who leads.", daysAgo: 21 },
  { name: "Noor Haddad", kind: "call", body: "Check in now that a lead is close", dueIn: -6 },
  { name: "Elena Petrova", kind: "meeting", body: "Second meeting with the full partnership. Positive.", daysAgo: 3 },
  { name: "Elena Petrova", kind: "task", body: "Send data room link and customer references", dueIn: 1 },
  { name: "Kwame Mensah", kind: "email", body: "Sent financial model and answered questions on gross margin.", daysAgo: 10 },
  { name: "Kwame Mensah", kind: "call", body: "Diligence call with their analyst", dueIn: 6 },
  { name: "Ingrid Solberg", kind: "note", body: "Signed. Wire expected this week.", daysAgo: 6 },
  { name: "Olivia Chen", kind: "email", body: "Passed: too early for their fund. Asked to stay in touch at Series A.", daysAgo: 7 },
  { name: "Jonas Weber", kind: "task", body: "Find a warm intro through the fintech founders group", dueIn: 3 },
];

const DAY = 86400000;
// A day offset at a believable time of day, so the history does not show every entry at the same minute.
const at = (today, days, seed = 0) => {
  const d = new Date(today.getTime() + days * DAY);
  if (days !== 0) d.setHours(9 + ((seed * 7) % 9), (seed * 13) % 60, 0, 0);
  return d;
};
const isoDay = (d) => d.toISOString().slice(0, 10);

/** Load the investors through the import Requests, the way an assistant brings in an export. */
export default function load(run, today = new Date()) {
  run("saveStages", { stages: STAGES.map((s, i) => ({ ...s, position: i + 1 })) });
  const cards = INVESTORS.map((inv, i) => ({
    title: inv.name, subtitle: inv.firm, stage_key: inv.stage, amount: inv.amount, labels: inv.labels,
    details: Object.fromEntries(Object.entries({ email: inv.email, website: inv.website, lost_reason: inv.lostReason }).filter(([, v]) => v)),
    stage_entered_at: at(today, -inv.inStage, i).toISOString(), created_at: at(today, -inv.age, i + 3).toISOString(), position: (i + 1) * 1024,
  }));
  const ids = new Map(run("importCards", { cards }).rows.map((row) => [row.title, row.id]));
  run("importActivities", { activities: ACTIVITIES.map((a, i) => ({
    card_id: ids.get(a.name), kind: a.kind, body: a.body,
    due_on: a.dueIn === undefined ? null : isoDay(at(today, a.dueIn)),
    done_at: a.daysAgo === undefined ? null : at(today, -a.daysAgo, i + 1).toISOString(),
  })) });
}

/** The same investors as a mock CRM export: one file of deals, one of activities. */
export function crmExport(today = new Date()) {
  const csv = (rows) => rows.map((r) => r.map((v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(",")).join("\n") + "\n";
  const name = (key) => STAGES.find((s) => s.stage_key === key).name;
  const deals = [["Deal - Title", "Deal - Value", "Deal - Currency", "Deal - Pipeline", "Deal - Stage", "Deal - Status", "Deal - Lost reason",
    "Deal - Last stage change", "Deal - Deal created", "Deal - Labels", "Person - Name", "Person - Email", "Organization - Name", "Organization - Website"]];
  for (const inv of INVESTORS) {
    const status = inv.stage === "committed" ? "won" : inv.stage === "passed" ? "lost" : "open";
    // A won or lost deal keeps the stage it was in when it closed, as CRMs do; the board maps it to Committed or Passed.
    const stage = status === "open" ? name(inv.stage) : "Diligence";
    deals.push([`${inv.firm} - ${inv.name}`, inv.amount, "USD", "Fundraising", stage, status, inv.lostReason || "",
      isoDay(at(today, -inv.inStage)), isoDay(at(today, -inv.age)), inv.labels.join(", "), inv.name, inv.email || "", inv.firm, inv.website || ""]);
  }
  const TYPE = { note: "Note", call: "Call", email: "Email", meeting: "Meeting", task: "Task" };
  const activities = [["Activity - Subject", "Activity - Type", "Activity - Due date", "Activity - Done", "Activity - Marked as done time", "Deal - Title"]];
  for (const a of ACTIVITIES) {
    const inv = INVESTORS.find((i) => i.name === a.name);
    const done = a.daysAgo !== undefined;
    const day = isoDay(at(today, done ? -a.daysAgo : a.dueIn));
    activities.push([a.body, TYPE[a.kind], day, done ? "Done" : "To do", done ? day : "", `${inv.firm} - ${inv.name}`]);
  }
  return { "deals.csv": csv(deals), "activities.csv": csv(activities) };
}

if (process.argv[1] && import.meta.url === new URL("file://" + process.argv[1]).href) {
  const { writeFileSync, mkdirSync } = await import("node:fs");
  const dir = new URL("./crm-export/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  for (const [file, text] of Object.entries(crmExport())) writeFileSync(new URL(file, dir), text);
  console.log("wrote crm-export/deals.csv and crm-export/activities.csv");
}
