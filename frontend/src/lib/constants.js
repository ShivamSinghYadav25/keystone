export const WORK_STATUSES = [
  "NEW",
  "ASSIGNED",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED",
  "CLOSED",
  "CANCELLED",
];

export const PRIORITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

export const ROLES = ["ADMIN", "MANAGER", "DISPATCHER", "TECHNICIAN", "CUSTOMER"];

export const AVAILABILITY = ["AVIALABLE", "BUSY", "UNAVIALABLE"];

export const STATUS_LABEL = {
  NEW: "New",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In Progress",
  ON_HOLD: "On Hold",
  COMPLETED: "Completed",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

export const STATUS_STYLE = {
  NEW: "bg-sky-50 text-sky-700 ring-sky-200",
  ASSIGNED: "bg-violet-50 text-violet-700 ring-violet-200",
  IN_PROGRESS: "bg-amber-50 text-amber-700 ring-amber-200",
  ON_HOLD: "bg-orange-50 text-orange-700 ring-orange-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CLOSED: "bg-slate-100 text-slate-600 ring-slate-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200",
};

export const PRIORITY_STYLE = {
  CRITICAL: "bg-rose-600 text-white",
  HIGH: "bg-orange-500 text-white",
  MEDIUM: "bg-amber-400 text-slate-900",
  LOW: "bg-slate-200 text-slate-700",
};

export const AVAILABILITY_STYLE = {
  AVIALABLE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  BUSY: "bg-amber-50 text-amber-700 ring-amber-200",
  UNAVIALABLE: "bg-rose-50 text-rose-700 ring-rose-200",
};

/** Allowed transitions, mirrored from WorkOrderServiceImpl. */
export const TRANSITIONS = {
  NEW: ["ASSIGNED", "CANCELLED"],
  ASSIGNED: ["IN_PROGRESS", "ON_HOLD", "CANCELLED"],
  IN_PROGRESS: ["ON_HOLD", "COMPLETED", "CANCELLED"],
  ON_HOLD: ["IN_PROGRESS", "CANCELLED"],
  COMPLETED: ["CLOSED", "IN_PROGRESS"],
  CLOSED: [],
  CANCELLED: [],
};

/** Human label for each transition button. */
export const TRANSITION_LABEL = {
  "NEW>ASSIGNED": "Assign Technician",
  "NEW>CANCELLED": "Cancel",
  "ASSIGNED>IN_PROGRESS": "Start Work",
  "ASSIGNED>ON_HOLD": "Put On Hold",
  "ASSIGNED>CANCELLED": "Cancel",
  "IN_PROGRESS>ON_HOLD": "Put On Hold",
  "IN_PROGRESS>COMPLETED": "Complete Work",
  "IN_PROGRESS>CANCELLED": "Cancel",
  "ON_HOLD>IN_PROGRESS": "Resume Work",
  "ON_HOLD>CANCELLED": "Cancel",
  "COMPLETED>CLOSED": "Close Work",
  "COMPLETED>IN_PROGRESS": "Reopen",
};

/** Authority required for each transition (ADMIN bypasses). */
export const TRANSITION_AUTHORITY = {
  ASSIGNED: "ASSIGN_WO",
  IN_PROGRESS: "START_WORK",
  ON_HOLD: "HOLD_WORK",
  COMPLETED: "COMPLETE_WORK",
  CLOSED: "CLOSE_WO",
  CANCELLED: "CANCEL_WO",
};

export const NAV_ITEMS = [
  {
    to: "/",
    label: "Dashboard",
    icon: "LayoutDashboard",
    permissions: ["VIEW_DASHBOARD", "VIEW_WO"],
  },
  {
    to: "/work-orders",
    label: "Work Orders",
    customerLabel: "My Requests",
    icon: "ClipboardList",
    permissions: ["VIEW_WO", "VIEW_OWN_REQUEST"],
  },
  {
    to: "/work-history",
    label: "Work History",
    icon: "History",
    permissions: ["VIEW_WO"],
  },
  {
    to: "/customers",
    label: "Customers",
    icon: "Building2",
    permissions: ["VIEW_CUSTOMER"],
  },
  {
    to: "/sites",
    label: "Sites",
    icon: "MapPin",
    permissions: ["VIEW_SITE"],
  },
  {
    to: "/technicians",
    label: "Technicians",
    icon: "Wrench",
    permissions: ["VIEW_WO"],
  },
  {
    to: "/notifications",
    label: "Notifications",
    icon: "Mail",
    permissions: ["SEND_NOTIFICATION"],
  },
  {
    to: "/users",
    label: "Users & Roles",
    icon: "Users",
    roles: ["ADMIN"],
    permissions: [],
  },
];

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateOnly(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

export function isOverdue(order) {
  if (!order?.slaDueDate) return false;
  if (["COMPLETED", "CLOSED", "CANCELLED"].includes(order.workStatus)) {
    return false;
  }
  return new Date(order.slaDueDate).getTime() < Date.now();
}

/** Convert an ISO date-time into the value a datetime-local input expects. */
export function toDateTimeLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
