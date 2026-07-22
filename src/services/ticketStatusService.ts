export type Status =
  | "Open"
  | "In Progress"
  | "Resolved"
  | "Closed"
  | "Cancelled";

const allowedTransitions: Record<Status, readonly Status[]> = {
  Open: ["In Progress", "Cancelled"],
  "In Progress": ["Resolved", "Cancelled"],
  Resolved: ["Closed"],
  Closed: [],
  Cancelled: [],
};

export function canTransition(from: Status, to: Status): boolean {
  return allowedTransitions[from].includes(to);
}
