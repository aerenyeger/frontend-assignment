export const statuses = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};
export const priorities = { urgent: 0, high: 1, normal: 2, low: 3 };
export const groups = [
  {
    id: "attention",
    label: "Needs attention",
    description: "Overdue or blocked work",
  },
  { id: "today", label: "Due today", description: "Unfinished work due today" },
  { id: "upcoming", label: "Upcoming", description: "Remaining active work" },
  { id: "done", label: "Completed", description: "Finished jobs" },
];
export const overdue = (job, today) => job.status !== "done" && job.due < today;
export const blocked = (job) => job.status === "blocked";
export const dueToday = (job, today) =>
  job.status !== "done" && job.due === today;
export const atRisk = (job, today) => overdue(job, today) || blocked(job);
export function groupOf(job, today) {
  if (job.status === "done") return "done";
  if (atRisk(job, today)) return "attention";
  if (dueToday(job, today)) return "today";
  return "upcoming";
}
export function dataset(items, mode) {
  if (mode === "empty") return [];
  if (mode !== "overloaded") return items;
  return Array.from({ length: 5 }, (_, i) =>
    items.map((job) =>
      i === 0 ? job : { ...job, id: job.id + "-" + (i + 1) },
    ),
  ).flat();
}
export function counts(items, today) {
  return {
    total: items.length,
    overdue: items.filter((j) => overdue(j, today)).length,
    blocked: items.filter(blocked).length,
    today: items.filter((j) => dueToday(j, today)).length,
    attention: items.filter((j) => atRisk(j, today)).length,
    done: items.filter((j) => j.status === "done").length,
  };
}
export function selectJobs(items, today, filters, people = {}) {
  const q = filters.search.trim().toLowerCase();
  return items
    .filter((j) => {
      const hay = [
        j.id,
        j.title,
        j.client,
        j.brand,
        j.type,
        statuses[j.status],
        j.priority,
        ...j.owners.flatMap((o) => [o, people[o]?.name || ""]),
      ]
        .join(" ")
        .toLowerCase();
      return (
        (!q || hay.includes(q)) &&
        (!filters.client || j.client === filters.client) &&
        (!filters.status || j.status === filters.status) &&
        (!filters.priority || j.priority === filters.priority) &&
        (!filters.owner || j.owners.includes(filters.owner)) &&
        (!filters.focus ||
          {
            overdue: () => overdue(j, today),
            blocked: () => blocked(j),
            today: () => dueToday(j, today),
            attention: () => atRisk(j, today),
            done: () => j.status === "done",
          }[filters.focus]?.())
      );
    })
    .sort(
      (a, b) =>
        Number(blocked(b)) - Number(blocked(a)) ||
        a.due.localeCompare(b.due) ||
        priorities[a.priority] - priorities[b.priority] ||
        a.id.localeCompare(b.id),
    );
}
export function clientRisk(items, clients, today) {
  return clients
    .map((c) => ({
      ...c,
      ...counts(
        items.filter((j) => j.client === c.name),
        today,
      ),
    }))
    .sort((a, b) => b.attention - a.attention || a.name.localeCompare(b.name));
}
export function daysLate(job, today) {
  return Math.round((Date.parse(today) - Date.parse(job.due)) / 86400000);
}
export function dateLabel(iso) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(iso));
}
