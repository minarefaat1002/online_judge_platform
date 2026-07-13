export function verdictTone(value) {
  if (value === "ACCEPTED") return "success";
  if (value === "QUEUED" || value === "COMPILING" || value === "RUNNING") return "pending";
  return "error";
}

export function formatDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}
