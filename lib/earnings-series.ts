const monthFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
});
const monthLabel = new Intl.DateTimeFormat("en-IN", {
  timeZone: "UTC",
  year: "numeric",
  month: "short",
});

function monthKey(date: Date) {
  const parts = monthFormat.formatToParts(date);
  const year = Number(parts.find(({ type }) => type === "year")?.value);
  const month = Number(parts.find(({ type }) => type === "month")?.value);
  return year * 12 + month - 1;
}

export function completionEarnings(
  jobs: readonly { charge: number; completedAt?: string | null }[],
  now = new Date(),
) {
  const end = monthKey(now);
  const rows = Array.from({ length: 6 }, (_, index) => {
    const key = end - 5 + index;
    const month = new Date(Date.UTC(Math.floor(key / 12), key % 12, 1, 12));
    return { key, label: monthLabel.format(month), amount: 0, jobs: 0 };
  });
  let undated = 0;

  for (const job of jobs) {
    const date = job.completedAt ? new Date(job.completedAt) : null;
    if (!date || !Number.isFinite(date.getTime())) {
      undated += 1;
      continue;
    }
    const row = rows[monthKey(date) - rows[0].key];
    if (row && date <= now && Number.isFinite(job.charge)) {
      row.amount += job.charge;
      row.jobs += 1;
    }
  }

  return { rows, undated };
}
