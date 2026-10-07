 import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import {PaymentTracker} from "./lib/PaymentTracker.jsx";
import { createRoot } from 'react-dom/client';
import { supabase, supabaseConfigured } from './supabase';
import { formatDate } from './lib/utils.js';
import { generatePropertyCode, initials, formatKes } from './lib/utils.js';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Droplets,
  FileText,
  Home,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Mail,
  Menu,
  MoreHorizontal,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  UserRound,
  Users,
  Wallet,
  X,
  Zap,
  Moon,
  Sun,
  Download,
} from "lucide-react";
import {
  currencyToNumber,
  loadWorkspace,
  mapPropertyRow,
  sameId,
} from "./workspace.jsx";
import "./styles.css";

const WorkspaceContext = createContext(null);

function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("Workspace context is not available.");
  return workspace;
}

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "analytics", label: "Rent analytics", icon: BarChart3 },
  { id: "properties", label: "Properties & houses", icon: Building2 },
  { id: "tenants", label: "Tenants", icon: Users },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "utilities", label: "Utilities", icon: Zap },
  { id: "expenses", label: "Expenses", icon: ReceiptText },
  { id: "reports", label: "Reports", icon: BarChart3 },
];

const properties = [
  {
    code: "HS-001",
    address: "14 Willow Crescent",
    unit: "House 01",
    tenant: "Jordan Miller",
    rent: "KSh 1,240",
    status: "Occupied",
    lease: "31 Oct 2026",
  },
  {
    code: "HS-002",
    address: "14 Willow Crescent",
    unit: "House 02",
    tenant: "Amina Okafor",
    rent: "KSh 1,180",
    status: "Occupied",
    lease: "15 Nov 2026",
  },
  {
    code: "HS-003",
    address: "9 Cedar Lane",
    unit: "House 01",
    tenant: "No tenant assigned",
    rent: "KSh 1,050",
    status: "Vacant",
    lease: "—",
  },
  {
    code: "HS-004",
    address: "9 Cedar Lane",
    unit: "House 02",
    tenant: "Leo Martinez",
    rent: "KSh 1,110",
    status: "Occupied",
    lease: "30 Sep 2026",
  },
  {
    code: "HS-005",
    address: "28 Parkview Road",
    unit: "House 01",
    tenant: "Grace Chen",
    rent: "KSh 1,320",
    status: "Occupied",
    lease: "01 Dec 2026",
  },
];

const tenants = [
  {
    initials: "JM",
    name: "Jordan Miller",
    property: "14 Willow Crescent · House 01",
    contact: "jordan.miller@email.com",
    status: "Up to date",
    since: "Oct 2024",
  },
  {
    initials: "AO",
    name: "Amina Okafor",
    property: "14 Willow Crescent · House 02",
    contact: "amina.okafor@email.com",
    status: "Partial payment",
    since: "Nov 2023",
  },
  {
    initials: "LM",
    name: "Leo Martinez",
    property: "9 Cedar Lane · House 02",
    contact: "leo.martinez@email.com",
    status: "Overdue",
    since: "Mar 2025",
  },
  {
    initials: "GC",
    name: "Grace Chen",
    property: "28 Parkview Road · House 01",
    contact: "grace.chen@email.com",
    status: "Up to date",
    since: "Dec 2024",
  },
];

const payments = [
  {
    tenant: "Jordan Miller",
    property: "14 Willow Crescent",
    date: "02 Sep 2026",
    amount: "KSh 1,240",
    method: "Bank transfer",
    status: "Paid",
  },
  {
    tenant: "Amina Okafor",
    property: "14 Willow Crescent",
    date: "03 Sep 2026",
    amount: "KSh 700",
    method: "Cash",
    status: "Partial",
  },
  {
    tenant: "Grace Chen",
    property: "28 Parkview Road",
    date: "01 Sep 2026",
    amount: "KSh 1,320",
    method: "Bank transfer",
    status: "Paid",
  },
  {
    tenant: "Leo Martinez",
    property: "9 Cedar Lane",
    date: "—",
    amount: "KSh 1,110",
    method: "—",
    status: "Overdue",
  },
];

const managerCalendarRecords = [
  {
    id: "aug-jordan",
    date: "2026-08-01",
    monthKey: "2026-08",
    tenant: "Jordan Miller",
    property: "14 Willow Crescent · House 01",
    description: "August rent and utilities",
    amountCents: 134820,
    method: "Bank transfer",
    status: "Paid",
  },
  {
    id: "sep-grace",
    date: "2026-09-01",
    monthKey: "2026-09",
    tenant: "Grace Chen",
    property: "28 Parkview Road · House 01",
    description: "September rent",
    amountCents: 132000,
    method: "Bank transfer",
    status: "Paid",
  },
  {
    id: "sep-jordan",
    date: "2026-09-02",
    monthKey: "2026-09",
    tenant: "Jordan Miller",
    property: "14 Willow Crescent · House 01",
    description: "September rent",
    amountCents: 124000,
    method: "Bank transfer",
    status: "Paid",
  },
  {
    id: "sep-amina",
    date: "2026-09-03",
    monthKey: "2026-09",
    tenant: "Amina Okafor",
    property: "14 Willow Crescent · House 02",
    description: "Partial September rent",
    amountCents: 70000,
    method: "Cash",
    status: "Partial",
  },
  {
    id: "sep-leo",
    date: "",
    monthKey: "2026-09",
    tenant: "Leo Martinez",
    property: "9 Cedar Lane · House 02",
    description: "September rent outstanding",
    amountCents: 0,
    method: "—",
    status: "Overdue",
  },
  {
    id: "oct-jordan-due",
    date: "2026-10-05",
    monthKey: "2026-10",
    tenant: "Jordan Miller",
    property: "14 Willow Crescent · House 01",
    description: "October rent due",
    amountCents: 124000,
    method: "—",
    status: "Upcoming",
  },
];

const jordanCalendarRecords = [
  {
    ...managerCalendarRecords[0],
    amountCents: 134820,
    description: "August rent and utilities",
    method: "Bank transfer",
  },
  {
    ...managerCalendarRecords[2],
    amountCents: 136440,
    description: "September rent and utilities",
    method: "Bank transfer",
  },
  {
    ...managerCalendarRecords[5],
    description: "October rent due",
  },
];

const utilityRows = [
  {
    house: "14 Willow · H01",
    tenant: "Jordan Miller",
    water: "KSh 38.00",
    electricity: "KSh 86.40",
    waste: "KSh 18.00",
    status: "Ready",
  },
  {
    house: "14 Willow · H02",
    tenant: "Amina Okafor",
    water: "KSh 42.50",
    electricity: "KSh 94.20",
    waste: "KSh 18.00",
    status: "Pending",
  },
  {
    house: "9 Cedar · H02",
    tenant: "Leo Martinez",
    water: "KSh 31.80",
    electricity: "KSh 74.10",
    waste: "KSh 18.00",
    status: "Ready",
  },
  {
    house: "28 Parkview · H01",
    tenant: "Grace Chen",
    water: "KSh 36.00",
    electricity: "KSh 81.60",
    waste: "KSh 18.00",
    status: "Ready",
  },
];

function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}
function exportCsv(filename, headers, rows) {
  const csv = [headers, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
function exportPdf(title, headers, rows) {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) {
    alert("Please allow pop-ups to export a PDF.");
    return;
  }
  const body = rows
    .map(
      (row) =>
        `<tr>${row.map((cell) => `<td>${String(cell ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</td>`).join("")}</tr>`,
    )
    .join("");
  win.document.write(
    `<html><head><title>${title}</title><style>body{font:14px Arial;color:#26323b;padding:34px}h1{font-size:22px;margin:0 0 7px}p{color:#6d7980;margin:0 0 24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #dfe5e7;padding:9px;text-align:left}th{background:#eef4f6;font-size:11px;text-transform:uppercase}td{font-size:12px}@media print{button{display:none}}</style></head><body><h1>${title}</h1><p>Harborstone Property Management · Generated ${new Date().toLocaleString()}</p><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table><script>window.onload=()=>window.print();</script></body></html>`,
  );
  win.document.close();
}
function exportRentReport(paymentRows) {
  exportPdf(
    "Rent Collection Report",
    ["Tenant", "Property", "Date", "Amount", "Method", "Status"],
    paymentRows.map((p) => [
      p.tenant,
      p.property,
      p.date,
      p.amount,
      p.method,
      p.status,
    ]),
  );
}
function exportTenantBalances(tenantRows) {
  exportCsv(
    "tenant-balances.csv",
    ["Tenant", "Property", "Status"],
    tenantRows.map((t) => [t.name, t.property, t.status]),
  );
}
function exportIncomeReport({ expected, collected, expenses }) {
  exportPdf(
    "Income and Expense Report",
    ["Metric", "Value"],
    [
      ["Expected rent", formatKes(expected)],
      ["Collected", formatKes(collected)],
      ["Operating expenses", formatKes(expenses)],
      ["Net collected", formatKes(collected - expenses)],
    ],
  );
}

function MonthPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const months = Array.from({ length: 12 }, (_, offset) => {
    const month = new Date();
    month.setDate(1);
    month.setMonth(month.getMonth() - offset);
    return month.toLocaleDateString("en-GB", {
      month: "long",
      year: "numeric",
    });
  });
  return (
    <div className="month-picker">
      <button className="select-button" onClick={() => setOpen(!open)}>
        <CalendarDays size={16} /> {value} <ChevronDown size={15} />
      </button>
      {open && (
        <div className="month-menu">
          {months.map((month) => (
            <button
              key={month}
              className={month === value ? "selected" : ""}
              onClick={() => {
                onChange(month);
                setOpen(false);
              }}
            >
              {month}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function RecordsCalendar({ records, audience }) {
  const today = new Date();
  const [month, setMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDay, setSelectedDay] = useState(null);
  const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
  const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  const monthRecords = records.filter((record) => record.monthKey === monthKey);
  const visibleRecords =
    selectedDay === null
      ? monthRecords
      : monthRecords.filter((record) => {
          if (!record.date) return false;
          return new Date(`${record.date}T00:00:00`).getDate() === selectedDay;
        });
  const firstWeekday = new Date(
    month.getFullYear(),
    month.getMonth(),
    1,
  ).getDay();
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const totalReceived = monthRecords.reduce(
    (total, record) =>
      total +
      (record.status === "Paid" || record.status === "Partial"
        ? record.amountCents
        : 0),
    0,
  );
  const changeMonth = (offset) => {
    setMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + offset, 1),
    );
    setSelectedDay(null);
  };
  const isTenant = audience === "tenant";
  const formatAmount = (amountCents) =>
    `KSh ${(amountCents / 100).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <section className={`panel records-calendar ${isTenant ? "tenant-records-calendar" : ""}`}>
      <div className="panel-header calendar-heading">
        <div>
          <div className="eyebrow">{isTenant ? "My account" : "Portfolio"}</div>
          <h2>{isTenant ? "Monthly payment calendar" : "Monthly records calendar"}</h2>
          <p>
            {isTenant
              ? "Review rent payments and due dates for your home."
              : "Review recorded rent activity across your properties."}
          </p>
        </div>
        <div className="calendar-month-control">
          <button
            className="icon-button"
            aria-label="Previous month"
            onClick={() => changeMonth(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <strong>
            {month.toLocaleDateString("en-GB", {
              month: "long",
              year: "numeric",
            })}
          </strong>
          <button
            className="icon-button"
            aria-label="Next month"
            disabled={monthKey >= currentMonthKey}
            onClick={() => changeMonth(1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="calendar-summary" aria-live="polite">
        <div>
          <span>Records this month</span>
          <strong>{monthRecords.length}</strong>
        </div>
        <div>
          <span>Received</span>
          <strong>{formatAmount(totalReceived)}</strong>
        </div>
      </div>
      <div className="calendar-layout">
        <div className="calendar-month-grid" role="grid" aria-label={month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}>
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div className="calendar-weekday" role="columnheader" key={day}>
              {day}
            </div>
          ))}
          {Array.from({ length: cellCount }, (_, index) => {
            const day = index - firstWeekday + 1;
            if (day < 1 || day > daysInMonth)
              return <div className="calendar-day calendar-day-empty" key={`empty-${index}`} />;
            const date = `${monthKey}-${String(day).padStart(2, "0")}`;
            const dayRecords = monthRecords.filter(
              (record) => (record.calendarDate || record.date) === date,
            );
            const isToday =
              today.getFullYear() === month.getFullYear() &&
              today.getMonth() === month.getMonth() &&
              today.getDate() === day;
            return (
              <button
                className={`calendar-day${dayRecords.length ? " has-records" : ""}${selectedDay === day ? " selected" : ""}${isToday ? " is-today" : ""}`}
                key={date}
                role="gridcell"
                aria-label={`${month.toLocaleDateString("en-GB", { month: "long" })} ${day}: ${dayRecords.length} record${dayRecords.length === 1 ? "" : "s"}`}
                aria-pressed={selectedDay === day}
                onClick={() =>
                  setSelectedDay((selected) => (selected === day ? null : day))
                }
              >
                <span>{day}</span>
                {dayRecords.length > 0 && (
                  <span className="calendar-day-count">
                    {dayRecords.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="calendar-records">
          <div className="calendar-records-heading">
            <strong>
              {selectedDay === null
                ? "Monthly activity"
                : `${month.toLocaleDateString("en-GB", { month: "short" })} ${selectedDay} activity`}
            </strong>
            {selectedDay !== null && (
              <button
                className="calendar-clear-filter"
                onClick={() => setSelectedDay(null)}
              >
                Show all
              </button>
            )}
          </div>
          {visibleRecords.length > 0 ? (
            <div className="calendar-record-list">
              {visibleRecords.map((record) => (
                <div className="calendar-record" key={record.id}>
                  <span
                    className={`calendar-record-marker ${record.status.toLowerCase()}`}
                  />
                  <div className="calendar-record-info">
                    <strong>{record.tenant}</strong>
                    <span>{record.description}</span>
                    <small>
                      {(record.calendarDate || record.date)
                        ? new Date(`${record.calendarDate || record.date}T00:00:00`).toLocaleDateString(
                            "en-GB",
                            { day: "2-digit", month: "short" },
                          )
                        : "Date not recorded"}
                      {" · "}
                      {record.property}
                    </small>
                  </div>
                  <div className="calendar-record-value">
                    <strong>
                      {record.amountCents > 0
                        ? formatAmount(record.amountCents)
                        : "—"}
                    </strong>
                    <Badge
                      tone={
                        record.status === "Paid"
                          ? "success"
                          : record.status === "Partial"
                            ? "warning"
                            : record.status === "Overdue"
                              ? "danger"
                              : "neutral"
                      }
                    >
                      {record.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="calendar-empty">
              <CalendarDays size={20} />
              <span>
                {monthRecords.length === 0
                  ? "No records for this month yet."
                  : "No records on this date. Choose another day or show all."}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

const apiBaseUrl = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
function apiUrl(path) {
  return `${apiBaseUrl}${path}`;
}
async function apiRequest(path, body, accessToken) {
  let response;
  try {
    response = await fetch(apiUrl(path), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Could not reach the server. Check your connection and make sure the API server is running, then try again.",
    );
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`The API returned an invalid response (${response.status}).`);
  }
  if (!response.ok) throw new Error(result.error || response.statusText);
  return result;
}
function RentCheckoutButton({ amountCents, email, tenantId, propertyId }) {
  const [status, setStatus] = useState("");
  const startCheckout = async () => {
    setStatus("Preparing secure checkout…");
    try {
      const result = await apiRequest("/api/create-checkout-session", {
        amountCents,
        email,
        tenantId,
        propertyId,
        description: "Residential rent payment",
        currency: "kes",
      });
      if (result.checkoutUrl) window.location.href = result.checkoutUrl;
      else setStatus(result.message || "Checkout is not configured.");
    } catch (error) {
      setStatus(error.message || "Could not start checkout.");
    }
  };
  return (
    <div className="checkout-action">
      <button className="button button-primary" onClick={startCheckout}>
        <CreditCard size={15} /> Pay online
      </button>
      {status && <span className="action-status">{status}</span>}
    </div>
  );
}
function PaymentMethodButton({
  method,
  amountCents,
  email,
  tenantId,
  propertyId,
}) {
  const [status, setStatus] = useState("");
  if (method === "Stripe Checkout")
    return (
      <RentCheckoutButton
        amountCents={amountCents}
        email={email}
        tenantId={tenantId}
        propertyId={propertyId}
      />
    );
  const instructions = {
    "M-Pesa": "Send via M-Pesa to the manager line.",
    "Pochi la Biashara":
      "Send via Pochi la Biashara to the registered business number.",
    "Bank transfer": "Use the property manager bank details.",
    Cash: "Record the cash payment with the manager.",
  };
  return (
    <div className="checkout-action">
      <button
        className="button button-primary"
        onClick={() => setStatus(`${method} selected. ${instructions[method]}`)}
      >
        <Wallet size={15} /> Use {method}
      </button>
      {status && <span className="action-status">{status}</span>}
    </div>
  );
}
async function sendTenantNotification(payload) {
  return apiRequest("/api/send-notification", payload);
}

function Icon({ name, ...props }) {
  const icons = {
    home: Home,
    user: User,
    users: Users,
    wallet: Wallet,
    alert: AlertCircle,
    check: CheckCircle2,
    water: Droplets,
    zap: Zap,
    calendar: CalendarDays,
    file: FileText,
    key: KeyRound,
  };
  const C = icons[name] || Home;
  return <C {...props} />;
}

function Badge({ children, tone = "neutral" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
function statusTone(status) {
  return status === "Paid" ||
    status === "Up to date" ||
    status === "Ready" ||
    status === "Occupied"
    ? "success"
    : status === "Partial" ||
        status === "Partial payment" ||
        status === "Pending"
      ? "warning"
      : status === "Overdue"
        ? "danger"
        : "neutral";
}

function Stat({ label, value, detail, icon, tone = "blue" }) {
  return (
    <div className="stat-block">
      <div className={`stat-icon ${tone}`}>
        <Icon name={icon} size={18} />
      </div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        <div className="stat-detail">{detail}</div>
      </div>
    </div>
  );
}

function ProfileMenu({ onSignOut }) {
  const { profile, user, navigateToPage } = useWorkspace();
  const [open, setOpen] = useState(false);
  const displayName = profile.full_name || user.email || "Property manager";
  return (
    <div className="profile-menu-wrap">
      <button
        className="profile-chip"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="avatar avatar-sm">{initials(displayName)}</span>
        <span className="profile-copy">
          <strong>{displayName}</strong>
          <small>{profile.role === "tenant" ? "Tenant" : "Property manager"}</small>
        </span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="profile-menu" role="menu">
          <div className="profile-menu-account">
            <strong>{displayName}</strong>
            <span>{user.email}</span>
            <small>{profile.role === "tenant" ? "Tenant account" : "Property manager account"}</small>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              navigateToPage("settings");
            }}
          >
            <Settings size={15} /> Settings
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function Header({ title, subtitle, onMenu, onAdd }) {
  const { signOut, openMobileNavigation } = useWorkspace();
  return (
    <header className="topbar">
      <button
        type="button"
        className="mobile-menu"
        onClick={onMenu || openMobileNavigation}
        aria-label="Open navigation"
      >
        <Menu size={21} />
      </button>
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="topbar-actions">
        <ProfileMenu onSignOut={signOut} />
        {onAdd && (
          <button className="button button-primary" onClick={onAdd}>
            <Plus size={17} /> Add new
          </button>
        )}
      </div>
    </header>
  );
}

function Analytics() {
  const {
    tenants: tenantRows,
    payments: paymentRows,
    expenses: expenseRows,
    navigateToPage,
  } = useWorkspace();
  const [month, setMonth] = useState(() =>
    new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
  );
  const monthDate = new Date(`${month} 1`);
  const monthKey = Number.isNaN(monthDate.getTime())
    ? new Date().toISOString().slice(0, 7)
    : `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}`;
  const rows = paymentRows.filter((payment) => payment.rent_month?.slice(0, 7) === monthKey);
  const expected = tenantRows.reduce((sum, tenant) => sum + tenant.monthlyRent, 0);
  const collected = rows
    .filter((payment) => ["Paid", "Partial"].includes(payment.status))
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const pending = Math.max(0, expected - collected);
  const total = expected;
  const collectedPct = total
    ? Math.min(100, Math.round((collected / total) * 100))
    : 0;
  const houseRows = tenantRows.map((tenant) => {
    const payment = rows.find((row) => sameId(row.tenant_id, tenant.id));
    return {
      tenant,
      amount: payment?.amount || "KSh 0",
      status: payment?.status || "Upcoming",
    };
  });
  return (
    <>
      <Header
        title="Rent analytics"
        subtitle="Compare collected rent with pending balances across your portfolio."
      />
      <div className="content-body">
        <div className="dashboard-toolbar">
          <div>
            <div className="eyebrow">Cash collection overview · KSh</div>
            <p className="analytics-note">
              Manager view · amounts are shown in Kenyan shillings
            </p>
          </div>
          <MonthPicker value={month} onChange={setMonth} />
        </div>
        <section className="stats-grid">
          <Stat
            label="Total rent expected"
            value={formatKes(expected)}
            detail={`For ${month}`}
            icon="wallet"
            tone="blue"
          />
          <Stat
            label="Collected rent"
            value={formatKes(collected)}
            detail={`${collectedPct}% collected`}
            icon="check"
            tone="green"
          />
          <Stat
            label="Pending balances"
            value={formatKes(pending)}
            detail={`${rows.filter((payment) => ["Partial", "Overdue"].includes(payment.status)).length} accounts need follow-up`}
            icon="alert"
            tone="amber"
          />
          <Stat
            label="Collection rate"
            value={`${collectedPct}%`}
            detail="Across occupied houses"
            icon="bar"
            tone="teal"
          />
        </section>
        <div className="analytics-grid">
          <section className="panel analytics-chart-panel">
            <div className="panel-header">
              <div>
                <h2>Collected vs pending</h2>
                <p>Rent collection status for {month}</p>
              </div>
              <Badge tone="neutral">{formatKes(total)} expected</Badge>
            </div>
            <div className="comparison-chart">
              <div className="comparison-axis">
                <span>KSh 6,000</span>
                <span>KSh 4,000</span>
                <span>KSh 2,000</span>
                <span>KSh 0</span>
              </div>
              <div className="comparison-bars">
                <div className="comparison-group">
                  <div className="bar-value collected-value">{formatKes(collected)}</div>
                  <div
                    className="analytics-bar collected-bar"
                    style={{ height: `${total ? Math.max(0, Math.min(100, (collected / total) * 100)) : 0}%` }}
                  />
                  <strong>Collected</strong>
                </div>
                <div className="comparison-group">
                  <div className="bar-value pending-value">{formatKes(pending)}</div>
                  <div
                    className="analytics-bar pending-bar"
                    style={{ height: `${total ? Math.max(0, Math.min(100, (pending / total) * 100)) : 0}%` }}
                  />
                  <strong>Pending</strong>
                </div>
              </div>
            </div>
            <div className="analytics-summary">
              <div>
                <span className="dot dot-blue" />
                <span>Collected rent</span>
                <strong>{formatKes(collected)}</strong>
              </div>
              <div>
                <span className="dot dot-amber" />
                <span>Pending balances</span>
                <strong>{formatKes(pending)}</strong>
              </div>
              <div>
                <span className="dot dot-gray" />
                <span>Expected rent</span>
                <strong>{formatKes(expected)}</strong>
              </div>
            </div>
          </section>
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>Collection by house</h2>
                <p>Where follow-up is needed</p>
              </div>
            </div>
            <div className="house-collection-list">
              {houseRows.map(({ tenant, amount, status }) => (
                <div key={tenant.id}>
                  <div><strong>{tenant.property}</strong><span>{tenant.name}</span></div>
                  <b>{amount}</b>
                  <Badge tone={statusTone(status)}>{status}</Badge>
                </div>
              ))}
              {houseRows.length === 0 && <p className="calendar-empty">No tenant records to report.</p>}
            </div>
          </section>
        </div>
        <section className="panel analytics-insight">
          <div className="insight-mark">
            <AlertCircle size={18} />
          </div>
          <div>
            <strong>Follow-up recommendation</strong>
            <p>Pending balances total {formatKes(pending)} for {month}. Follow up with tenants who have partial or overdue records.</p>
          </div>
          <button
            className="text-button"
            onClick={() => navigateToPage("payments")}
          >
            Open follow-up list <ArrowUpRight size={15} />
          </button>
        </section>
      </div>
    </>
  );
}

function Dashboard({ setPage, onAdd }) {
  const {
    profile,
    properties: propertyRows,
    tenants: tenantRows,
    payments: paymentRows,
    maintenanceRequests,
    reloadWorkspace,
  } = useWorkspace();
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);
  const [requestBusy, setRequestBusy] = useState("");
  const [requestError, setRequestError] = useState("");
  const updateRequest = async (request, status) => {
    setRequestBusy(request.id);
    setRequestError("");
    try {
      const { error } = await supabase
        .from("maintenance_requests")
        .update({ status })
        .eq("id", request.id);
      if (error) throw error;
      await reloadWorkspace();
    } catch (error) {
      setRequestError(error.message || "Could not update this request.");
    } finally {
      setRequestBusy("");
    }
  };
  const [addingRequest, setAddingRequest] = useState(false);
  const [newRequest, setNewRequest] = useState({ tenantId: "", message: "" });
  const assignedTenants = tenantRows.filter((tenant) => tenant.property_id);
  const addRequest = async (event) => {
    event.preventDefault();
    const tenant = assignedTenants.find((row) => sameId(row.id, newRequest.tenantId));
    if (!tenant || !newRequest.message.trim()) {
      setRequestError("Choose a tenant and describe the request.");
      return;
    }
    setRequestBusy("new");
    setRequestError("");
    try {
      const { error } = await supabase.from("maintenance_requests").insert({
        manager_id: profile.id,
        tenant_id: tenant.id,
        property_id: tenant.property_id,
        message: newRequest.message.trim().slice(0, 500),
      });
      if (error) throw error;
      await reloadWorkspace();
      setNewRequest({ tenantId: "", message: "" });
      setAddingRequest(false);
    } catch (error) {
      setRequestError(error.message || "Could not add this request.");
    } finally {
      setRequestBusy("");
    }
  };
  const deleteRequest = async (request) => {
    if (!window.confirm("Remove this maintenance request? It will also disappear for the tenant.")) return;
    setRequestBusy(request.id);
    setRequestError("");
    try {
      const { data, error } = await supabase
        .from("maintenance_requests")
        .delete()
        .eq("id", request.id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("This request could not be removed.");
      await reloadWorkspace();
    } catch (error) {
      setRequestError(error.message || "Could not delete this request.");
    } finally {
      setRequestBusy("");
    }
  };
  const [reminderStatus, setReminderStatus] = useState("");
  const [period, setPeriod] = useState(() =>
    new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
  );
  const periodDate = new Date(`${period} 1`);
  const periodKey = Number.isNaN(periodDate.getTime())
    ? new Date().toISOString().slice(0, 7)
    : `${periodDate.getFullYear()}-${String(periodDate.getMonth() + 1).padStart(2, "0")}`;
  const periodPayments = paymentRows.filter(
    (payment) => payment.rent_month?.slice(0, 7) === periodKey,
  );
  const occupiedProperties = propertyRows.filter((property) =>
    tenantRows.some((tenant) => sameId(tenant.property_id, property.id)),
  );
  const expectedRent = occupiedProperties.reduce(
    (total, property) => total + Number(property.monthly_rent || 0),
    0,
  );
  const collectedRent = periodPayments
    .filter((payment) => ["Paid", "Partial"].includes(payment.status))
    .reduce((total, payment) => total + Number(payment.amount || 0), 0);
  const outstandingRent = Math.max(0, expectedRent - collectedRent);
  const collectionRate = expectedRent
    ? Math.min(100, (collectedRent / expectedRent) * 100)
    : 0;
  const attentionPayments = periodPayments.filter((payment) =>
    ["Partial", "Overdue"].includes(payment.status),
  );
  const sendReminder = async (payment) => {
    const tenant = tenantRows.find((row) => sameId(row.id, payment.tenant_id));
    if (!tenant?.contact) {
      setReminderStatus(`No email address is available for ${payment.tenant}.`);
      return;
    }
    setReminderStatus(`Sending reminder to ${tenant.name}…`);
    try {
      const result = await sendTenantNotification({
        type: "rent_due",
        to: tenant.contact,
        tenantName: tenant.name,
        property: tenant.property,
        amount: payment.amount,
        message: `This is a reminder about your ${period} rent payment, currently marked ${payment.status.toLowerCase()}.`,
      });
      setReminderStatus(
        result.delivered
          ? `Reminder sent to ${tenant.contact}.`
          : result.message || "Email notifications are not configured.",
      );
    } catch (error) {
      setReminderStatus(`Could not send reminder: ${error.message}`);
    }
  };
  const propertyCount = propertyRows.length;
  const vacantCount = propertyCount - occupiedProperties.length;
  const occupancyPct = propertyCount
    ? Math.round((occupiedProperties.length / propertyCount) * 100)
    : 0;
  const openRequests = maintenanceRequests.filter(
    (request) => !["Resolved", "Completed", "Closed"].includes(request.status),
  ).length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return (
    <>
      <Header
        title={`${greeting}, ${(profile.full_name || "Manager").split(" ")[0]}`}
        subtitle={`Here is your portfolio overview for ${period}.`}
        onAdd={onAdd}
      />
      <div className="content-body dashboard-body">
        <div className="dashboard-toolbar">
          <div className="eyebrow">Portfolio overview</div>
          <div className="quick-actions">
            <button type="button" onClick={() => setPage("tenants")}>
              <Users size={15} /> Tenants
            </button>
            <button type="button" onClick={() => setPage("payments")}>
              <CreditCard size={15} /> Payments
            </button>
            <button type="button" onClick={() => setPage("expenses")}>
              <ReceiptText size={15} /> Expenses
            </button>
            <button type="button" onClick={() => setMaintenanceOpen(true)}>
              <ClipboardList size={15} /> Requests
              {openRequests > 0 && <b>{openRequests}</b>}
            </button>
          </div>
          <MonthPicker value={period} onChange={setPeriod} />
        </div>
        <section className="stats-grid">
          <Stat
            label="Total properties"
            value={String(propertyCount)}
            detail={`${occupiedProperties.length} occupied · ${vacantCount} vacant`}
            icon="home"
            tone="blue"
          />
          <Stat
            label="Expected rent"
            value={formatKes(expectedRent)}
            detail={`For ${period}`}
            icon="wallet"
            tone="green"
          />
          <Stat
            label="Collected so far"
            value={formatKes(collectedRent)}
            detail={`${collectionRate.toFixed(1)}% of expected rent`}
            icon="check"
            tone="teal"
          />
          <Stat
            label="Outstanding"
            value={formatKes(outstandingRent)}
            detail={`${attentionPayments.length} payments need attention`}
            icon="alert"
            tone="amber"
          />
        </section>
        <section className="main-grid dashboard-grid">
          <div className="panel panel-large">
            <div className="panel-header">
              <div>
                <h2>Rent collection</h2>
                <p>Payments received this month</p>
              </div>
              <button
                className="text-button"
                onClick={() => setPage("payments")}
              >
                View all payments <ArrowUpRight size={15} />
              </button>
            </div>
            <div className="collection-total">
              <strong>{formatKes(collectedRent)}</strong>
              <span>of {formatKes(expectedRent)} expected</span>
            </div>
            <div className="progress">
              <div style={{ width: `${collectionRate}%` }} />
            </div>
            <div className="progress-meta">
              <span>{collectionRate.toFixed(1)}% collected</span>
              <span>{period}</span>
            </div>
            <div className="mini-rows">
              <div>
                <span>Paid in full</span>
                <strong>{formatKes(periodPayments.filter((p) => p.status === "Paid").reduce((sum, p) => sum + Number(p.amount || 0), 0))}</strong>
                <em>{periodPayments.filter((p) => p.status === "Paid").length} payments</em>
              </div>
              <div>
                <span>Partial payment</span>
                <strong>{formatKes(periodPayments.filter((p) => p.status === "Partial").reduce((sum, p) => sum + Number(p.amount || 0), 0))}</strong>
                <em>{periodPayments.filter((p) => p.status === "Partial").length} payments</em>
              </div>
              <div>
                <span>Outstanding</span>
                <strong>{formatKes(outstandingRent)}</strong>
                <em>{attentionPayments.length} payments need follow-up</em>
              </div>
            </div>
          </div>
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>Occupancy</h2>
                <p>Current property status</p>
              </div>
              <button
                className="more-button"
                aria-label="View properties"
                onClick={() => setPage("properties")}
              >
                <MoreHorizontal size={18} />
              </button>
            </div>
            <div className="occupancy-wrap">
              <div
                className="donut"
                style={{ background: `conic-gradient(#5e7c82 0 ${occupancyPct * 3.6}deg, #e9ede7 ${occupancyPct * 3.6}deg 360deg)` }}
              >
                <div>
                  <strong>{occupancyPct}%</strong>
                  <span>occupied</span>
                </div>
              </div>
              <div className="legend">
                <div>
                  <i className="dot dot-blue" />
                  <span>Occupied</span>
                  <strong>{occupiedProperties.length} houses</strong>
                </div>
                <div>
                  <i className="dot dot-gray" />
                  <span>Vacant</span>
                  <strong>{vacantCount} houses</strong>
                </div>
                <button
                  className="link-row"
                  onClick={() => setPage("properties")}
                >
                  Manage properties <ArrowUpRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </section>
        <section className="main-grid">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>Payments needing attention</h2>
                <p>Follow up before the month closes</p>
              </div>
              <button
                className="text-button"
                onClick={() => setPage("payments")}
              >
                View payments <ArrowUpRight size={15} />
              </button>
            </div>
            <div className="attention-list">
              {attentionPayments.map((payment) => (
                <div className="attention-row" key={payment.id}>
                <span className="attention-icon amber">
                  <Wallet size={16} />
                </span>
                <div>
                  <strong>{payment.tenant}</strong>
                  <span>{payment.status} payment · {payment.property}</span>
                </div>
                <b>{payment.amount}</b>
                  <button
                    className="row-action"
                    onClick={() => void sendReminder(payment)}
                  >
                    Remind
                  </button>
                </div>
                ))}
                {reminderStatus && (
                  <p className="action-status" role="status">
                    {reminderStatus}
                  </p>
                )}
              {attentionPayments.length === 0 && (
                <div className="tenant-maintenance-empty">
                  <CheckCircle2 size={17} />
                  <span>No payment follow-ups for {period}.</span>
                </div>
              )}
            </div>
          </div>
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>Upcoming dates</h2>
                <p>Important property events</p>
              </div>
              <button
                className="more-button"
                aria-label="View maintenance requests"
                onClick={() => setMaintenanceOpen(true)}
              >
                <MoreHorizontal size={18} />
              </button>
            </div>
            <div className="upcoming-list">
              {maintenanceRequests.slice(0, 3).map((request) => (
                <div key={request.id}>
                  <span className="date-box">
                    <b>{new Date(request.created_at).getDate()}</b>
                    <small>{new Date(request.created_at).toLocaleDateString("en-GB", { month: "short" })}</small>
                  </span>
                  <div>
                    <strong>{request.message}</strong>
                    <span>{request.tenantName} · {request.status}</span>
                  </div>
                </div>
              ))}
              {maintenanceRequests.length === 0 && (
                <div className="calendar-empty">No maintenance requests yet.</div>
              )}
            </div>
          </div>
        </section>
        <section className="panel table-panel">
          <div className="panel-header">
            <div>
              <h2>Properties at a glance</h2>
              <p>Latest occupancy and rent status</p>
            </div>
            <button
              className="text-button"
              onClick={() => setPage("properties")}
            >
              View all properties <ArrowUpRight size={15} />
            </button>
          </div>
          <PropertyTable compact rows={propertyRows.slice(0, 4)} />
        </section>
        <RecordsCalendar records={paymentRows.map((payment) => ({
          ...payment,
          date: payment.calendarDate,
          description: payment.description || "Rent payment",
        }))} audience="manager" />
        {maintenanceOpen && (
          <div
            className="modal-backdrop"
            onClick={() => setMaintenanceOpen(false)}
          >
            <section
              className="modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="maintenance-list-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <div className="eyebrow">Property activity</div>
                  <h2 id="maintenance-list-title">Maintenance requests</h2>
                </div>
                <button
                  type="button"
                  className="more-button"
                  onClick={() => setMaintenanceOpen(false)}
                  aria-label="Close maintenance requests"
                >
                  <X size={18} />
                </button>
              </div>
              {addingRequest ? (
                <form className="request-add-form" onSubmit={addRequest}>
                  <select
                    value={newRequest.tenantId}
                    onChange={(event) => setNewRequest({ ...newRequest, tenantId: event.target.value })}
                    required
                  >
                    <option value="">Select tenant…</option>
                    {assignedTenants.map((tenant) => (
                      <option key={tenant.id} value={tenant.id}>
                        {tenant.name} · {tenant.property}
                      </option>
                    ))}
                  </select>
                  <textarea
                    value={newRequest.message}
                    maxLength={500}
                    rows={3}
                    placeholder="Describe the issue (e.g. leaking tap in kitchen)"
                    onChange={(event) => setNewRequest({ ...newRequest, message: event.target.value })}
                    required
                  />
                  <div className="request-actions">
                    <button type="button" className="filter-button" onClick={() => setAddingRequest(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="button button-primary" disabled={requestBusy === "new"}>
                      <Plus size={15} /> {requestBusy === "new" ? "Adding…" : "Add request"}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  className="button button-primary request-add-button"
                  onClick={() => setAddingRequest(true)}
                  disabled={assignedTenants.length === 0}
                >
                  <Plus size={15} /> Add request
                </button>
              )}
              {maintenanceRequests.length ? (
                <div className="expense-list">
                  {maintenanceRequests.map((request) => (
                    <div key={request.id}>
                      <span className="expense-icon">
                        <ClipboardList size={16} />
                      </span>
                      <div>
                        <strong>{request.message}</strong>
                        <span>
                          {request.tenantName} · {request.propertyName} ·{" "}
                          {request.status}
                        </span>
                      </div>
                      <span>{formatDate(request.created_at?.slice(0, 10))}</span>
                      <div className="request-actions">
                        {request.status === "submitted" && (
                          <button type="button" className="filter-button" disabled={requestBusy === request.id} onClick={() => void updateRequest(request, "in_progress")}>
                            Start work
                          </button>
                        )}
                        {["submitted", "in_progress"].includes(request.status) && (
                          <button type="button" className="filter-button" disabled={requestBusy === request.id} onClick={() => void updateRequest(request, "resolved")}>
                            <CheckCircle2 size={14} /> Mark fulfilled
                          </button>
                        )}
                        <button type="button" className="filter-button danger" disabled={requestBusy === request.id} onClick={() => void deleteRequest(request)}>
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="calendar-empty">No maintenance requests yet.</p>
              )}
              {requestError && (
                <div className="form-error" role="alert"><AlertCircle size={15} /> {requestError}</div>
              )}
            </section>
          </div>
        )}
      </div>
    </>
  );
}

function PropertyTable({ compact = false, rows: customRows, onEdit }) {
  const rows = customRows || [];
  const [selectedProperty, setSelectedProperty] = useState(null);
  return (
    <>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Property</th>
              <th>Client / tenant</th>
              <th>Purpose</th>
              <th>Monthly rent</th>
              <th>Status</th>
              <th>Lease ends</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id || row.code}>
                <td>
                  <div className="table-primary">
                    <span className="property-mark">
                      <Home size={15} />
                    </span>
                    <span>
                      <strong>{row.address}</strong>
                      <small>
                        {row.houseName || row.unit} · {row.code}
                      </small>
                    </span>
                  </div>
                </td>
                <td>{row.tenant}</td>
                <td>{row.purpose || "Residential rental"}</td>
                <td>
                  <strong>{row.rent}</strong>
                </td>
                <td>
                  <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                </td>
                <td>{row.lease}</td>
                <td>
                  <button
                    type="button"
                    className="more-button"
                    aria-label={`${onEdit ? "Edit" : "View"} ${row.address}`}
                    onClick={() => onEdit ? onEdit(row) : setSelectedProperty(row)}
                  >
                    {onEdit ? <Pencil size={15} /> : <MoreHorizontal size={17} />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selectedProperty && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedProperty(null)}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="property-details-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">Property record</div>
                <h2 id="property-details-title">{selectedProperty.address}</h2>
              </div>
              <button
                type="button"
                className="more-button"
                onClick={() => setSelectedProperty(null)}
                aria-label="Close property details"
              >
                <X size={18} />
              </button>
            </div>
            <div className="metric-list">
              <div><span>House</span><strong>{selectedProperty.houseName || selectedProperty.unit}</strong></div>
              <div><span>Tenant</span><strong>{selectedProperty.tenant}</strong></div>
              <div><span>Purpose</span><strong>{selectedProperty.purpose || "Residential rental"}</strong></div>
              <div><span>Monthly rent</span><strong>{selectedProperty.rent}</strong></div>
              <div><span>Status</span><Badge tone={statusTone(selectedProperty.status)}>{selectedProperty.status}</Badge></div>
              <div><span>Lease ends</span><strong>{selectedProperty.lease}</strong></div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function Properties() {
  const {
    properties: propertyRows,
    tenants: tenantRows,
    user,
    reloadWorkspace,
    registerProperty,
    registerTenantAssignment,
    workspaceError,
  } = useWorkspace();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All status");
  const [editing, setEditing] = useState(null);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState({
    address: "",
    houseName: "",
    purpose: "Residential rental",
    rent: "KSh 0",
    leaseEnd: "",
    tenantId: "",
  });
  const filtered = propertyRows.filter((property) => {
    const matchesQuery = `${property.address} ${property.houseName} ${property.tenant} ${property.purpose}`
      .toLowerCase()
      .includes(query.toLowerCase());
    return (
      matchesQuery &&
      (statusFilter === "All status" || property.status === statusFilter)
    );
  });
  const openEditor = (row) => {
    setEditing(row.id);
    setDraft({
      address: row.address,
      houseName: row.houseName || row.unit,
      purpose: row.purpose || "Residential rental",
      rent: row.rent,
      leaseEnd: row.lease_end || "",
      tenantId:
        tenantRows.find((tenant) => sameId(tenant.property_id, row.id))?.id || "",
    });
  };
  const addProperty = () => {
    setEditing("new");
    setSaveError("");
    setDraft({
      address: "",
      houseName: "House 01",
      purpose: "Residential rental",
      rent: "KSh 0",
      leaseEnd: "",
      tenantId: "",
    });
  };
  const saveProperty = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError("");
    try {
      let newlyCreatedProperty = null;
      let propertyId = editing;
      const values = {
        address: draft.address.trim(),
        house_name: draft.houseName.trim(),
        purpose: draft.purpose.trim(),
        monthly_rent: currencyToNumber(draft.rent),
        lease_end: draft.leaseEnd || null,
      };
      if (editing === "new") {
        const { data, error } = await supabase
          .from("properties")
          .insert({
            ...values,
            manager_id: user.id,
            code: generatePropertyCode(),
          })
          .select()
          .single();
        if (error) throw error;
        newlyCreatedProperty = data;
        propertyId = data.id;
        registerProperty(newlyCreatedProperty);
        setEditing(propertyId);
      } else {
        const { error } = await supabase
          .from("properties")
          .update(values)
          .eq("id", editing);
        if (error) throw error;
      }
      if (draft.tenantId) {
        const tenant = tenantRows.find((row) => sameId(row.id, draft.tenantId));
        if (!tenant) {
          throw new Error(
            "The selected tenant is no longer available. Refresh and try again.",
          );
        }
        if (!sameId(tenant.property_id, propertyId)) {
          const { error } = await supabase
            .from("tenants")
            .update({ property_id: propertyId })
            .eq("id", tenant.id)
            .eq("manager_id", user.id)
            .select("id")
            .single();
          if (error) {
            throw new Error(
              `The property was saved, but tenant assignment failed: ${error.message}`,
            );
          }
          registerTenantAssignment({ ...tenant, property_id: propertyId });
        }
      }
      await reloadWorkspace();
      setEditing(null);
    } catch (error) {
      setSaveError(
        error.code === "42501" || /row-level security/i.test(error.message || "")
          ? "Supabase rejected this property under its database policy. Confirm the manager role and property policy in the same Supabase project configured for this app, then sign out and back in."
          : error.message || "Could not save this property.",
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <>
      <Header
        title="Properties & houses"
        subtitle="Manage house names, clients, purposes, occupancy and rental terms."
        onAdd={addProperty}
      />
      <div className="content-body">
        <div className="page-toolbar">
          <div className="search-field">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search houses, clients or purpose"
            />
          </div>
          <div className="toolbar-actions">
            <select
              className="filter-button"
              aria-label="Filter properties by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option>All status</option>
              <option>Occupied</option>
              <option>Vacant</option>
            </select>
            <button className="button button-primary" onClick={addProperty}>
              <Plus size={17} /> Add house
            </button>
          </div>
        </div>
        {workspaceError && (
          <div className="form-error" role="alert">
            <AlertCircle size={15} />
            <span>{workspaceError}</span>
            <button
              className="button button-secondary"
              onClick={() => void reloadWorkspace()}
            >
              Retry register refresh
            </button>
          </div>
        )}
        <section className="stats-strip">
          <Stat
            label="All houses"
            value={String(propertyRows.length)}
            detail="Across your portfolio"
            icon="home"
            tone="blue"
          />
          <Stat
            label="Occupied"
            value={String(
              propertyRows.filter((p) => p.status === "Occupied").length,
            )}
            detail="Active client agreements"
            icon="key"
            tone="green"
          />
          <Stat
            label="Vacant"
            value={String(
              propertyRows.filter((p) => p.status === "Vacant").length,
            )}
            detail="Ready to assign"
            icon="alert"
            tone="amber"
          />
        </section>
        <div className="panel table-panel">
          <div className="panel-header">
            <div>
              <h2>Property register</h2>
              <p>
                {filtered.length} of {propertyRows.length} houses shown ·
                Manager editable
              </p>
            </div>
            <div className="export-actions">
              <button
                className="filter-button"
                onClick={() =>
                  exportCsv(
                    "properties-register.csv",
                    [
                      "Property",
                      "House name",
                      "Client",
                      "Purpose",
                      "Monthly rent",
                      "Status",
                      "Lease ends",
                    ],
                    propertyRows.map((p) => [
                      p.address,
                      p.houseName,
                      p.tenant,
                      p.purpose,
                      p.rent,
                      p.status,
                      p.lease,
                    ]),
                  )
                }
              >
                <Download size={15} /> CSV
              </button>
              <button
                className="filter-button"
                onClick={() =>
                  exportPdf(
                    "Property Register",
                    [
                      "Property",
                      "House name",
                      "Client",
                      "Purpose",
                      "Rent",
                      "Status",
                      "Lease ends",
                    ],
                    propertyRows.map((p) => [
                      p.address,
                      p.houseName,
                      p.tenant,
                      p.purpose,
                      p.rent,
                      p.status,
                      p.lease,
                    ]),
                  )
                }
              >
                <FileText size={15} /> PDF
              </button>
            </div>
          </div>
          <PropertyTable rows={filtered} onEdit={openEditor} />
        </div>
      </div>
      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveProperty}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">Manager edit</div>
                <h2>
                  {editing === "new" ? "Add house" : "Edit house"}
                </h2>
              </div>
              <button
                type="button"
                className="more-button"
                onClick={() => setEditing(null)}
              >
                <X size={18} />
              </button>
            </div>
            <p className="modal-copy">
              Update the house details, rental terms, and lease end date.
            </p>
            <div className="form-two">
              <label>
                Property address
                <input
                  required
                  value={draft.address}
                  onChange={(e) =>
                    setDraft({ ...draft, address: e.target.value })
                  }
                  placeholder="14 Willow Crescent"
                />
              </label>
              <label>
                House name
                <input
                  required
                  value={draft.houseName}
                  onChange={(e) =>
                    setDraft({ ...draft, houseName: e.target.value })
                  }
                  placeholder="House 01"
                />
              </label>
            </div>
            <label>
              What is this rental for?
              <input
                required
                value={draft.purpose}
                onChange={(e) =>
                  setDraft({ ...draft, purpose: e.target.value })
                }
                placeholder="Residential rental, office, shop, etc."
              />
            </label>
            <label>
              Monthly rent
              <input
                required
                value={draft.rent}
                onChange={(e) => setDraft({ ...draft, rent: e.target.value })}
                placeholder="KSh 45,000"
              />
            </label>
            <label>
              Lease ends
              <input
                type="date"
                value={draft.leaseEnd}
                onChange={(e) =>
                  setDraft({ ...draft, leaseEnd: e.target.value })
                }
              />
            </label>
            <label>
              Assign tenant
              <select
                value={draft.tenantId}
                onChange={(event) =>
                  setDraft({ ...draft, tenantId: event.target.value })
                }
              >
                <option value="">Keep existing assignments</option>
                {tenantRows.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.name} ({tenant.contact})
                  </option>
                ))}
              </select>
              <small>
                Selecting a tenant assigned to another house moves them here.
                Other tenants already linked to this house remain linked;
                leaving this unchanged does not remove any assignments.
              </small>
            </label>
            {saveError && (
              <div className="form-error" role="alert">
                <AlertCircle size={15} /> {saveError}
              </div>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="button button-primary"
                disabled={saving}
              >
                <CheckCircle2 size={15} /> {saving ? "Saving…" : "Save house"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function Tenants() {
  const {
    tenants: tenantRecords,
    properties: propertyRecords,
    user,
    reloadWorkspace,
    registerTenantAssignment,
  } = useWorkspace();
  const [query, setQuery] = useState("");
  const [tenantFilter, setTenantFilter] = useState("All tenants");
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [draft, setDraft] = useState({
    name: "",
    contact: "",
    phone: "",
    property_id: "",
    since: "",
  });
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = tenantRecords.filter((tenant) => {
    const matchesQuery = `${tenant.name} ${tenant.property} ${tenant.contact}`
      .toLowerCase()
      .includes(normalizedQuery);
    const matchesStatus =
      tenantFilter === "All tenants" || tenant.status === tenantFilter;
    return matchesQuery && matchesStatus;
  });
  const saveTenant = (event) => {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    setNotice("");
    void (async () => {
      try {
        const { data, error } = await supabase
          .from("tenants")
          .insert({
            manager_id: user.id,
            full_name: draft.name.trim(),
            email: draft.contact.trim().toLowerCase(),
            phone: draft.phone.trim() || null,
            property_id: draft.property_id,
            lease_start: draft.since || null,
          })
          .select("id, full_name, email, auth_user_id")
          .single();
        if (error) throw error;
        registerTenantAssignment({
          ...data,
          manager_id: user.id,
          property_id: draft.property_id,
          phone: draft.phone.trim() || null,
          lease_start: draft.since || null,
        });
        await reloadWorkspace();
        setShowAddForm(false);
        setDraft({
          name: "",
          contact: "",
          phone: "",
          property_id: "",
          since: "",
        });
        if (data.auth_user_id) {
          setNotice("The existing tenant account was linked to this rental record.");
        } else {
          setNotice(
            "Tenant added. They can register later using this email address, and their account will link automatically.",
          );
        }
      } catch (error) {
        setSaveError(error.message || "Could not save the tenant record.");
      } finally {
        setSaving(false);
      }
    })();
  };
  const inviteTenant = async (tenant) => {
    setNotice("");
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (!data.session) throw new Error("Your session has expired. Sign in again.");
      const response = await fetch(apiUrl("/api/tenants/invite"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.session.access_token}`,
        },
        body: JSON.stringify({ tenantId: tenant.id }),
      });
      const invitation = await response.json();
      if (!response.ok)
        throw new Error(invitation.error || "Could not invite this tenant.");
      setNotice(invitation.message);
      await reloadWorkspace();
    } catch (error) {
      setNotice(`Invitation failed: ${error.message}`);
    }
  };
  return (
    <>
      <Header
        title="Tenants"
        subtitle="Keep tenant records, lease information and balances in one place."
        onAdd={() => setShowAddForm(true)}
      />
      <div className="content-body">
        <div className="page-toolbar">
          <div className="search-field">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, property or email"
              aria-label="Search tenants by name, property or email"
            />
          </div>
          <div className="toolbar-actions">
            <label className="tenant-filter-label">
              <span className="sr-only">Filter tenants by payment status</span>
              <select
                className="filter-button tenant-filter"
                value={tenantFilter}
                onChange={(event) => setTenantFilter(event.target.value)}
              >
                <option>All tenants</option>
                <option>Up to date</option>
                <option>Partial payment</option>
                <option>Overdue</option>
                <option>No payment record</option>
              </select>
            </label>
            <button
              className="filter-button"
              onClick={() =>
                exportCsv(
                  "tenants.csv",
                  ["Name", "Property", "Contact", "Status", "Tenant since"],
                  filtered.map((t) => [
                    t.name,
                    t.property,
                    t.contact,
                    t.status,
                    t.since,
                  ]),
                )
              }
            >
              <Download size={15} /> Export CSV
            </button>
            <button
              className="button button-primary"
              onClick={() => setShowAddForm(true)}
            >
              <Plus size={17} /> Add tenant
            </button>
          </div>
        </div>
        <p className="tenant-results" aria-live="polite">
          Showing {filtered.length} of {tenantRecords.length} tenants
        </p>
        {notice && (
          <div className="tenant-notice" role="status">
            {notice}
          </div>
        )}
        <div className="tenant-grid">
          {filtered.map((t) => (
            <article className="tenant-card" key={t.id}>
              <div className="tenant-card-head">
                <span className="avatar">{t.initials}</span>
                <button
                  className="more-button"
                  onClick={() => setSelectedTenant(t)}
                  aria-label={`View ${t.name}'s tenant details`}
                  title="View tenant details"
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>
              <h3>{t.name}</h3>
              <p className="muted">{t.property}</p>
              <a className="tenant-card-line" href={`mailto:${t.contact}`}>
                <UserRound size={14} />
                {t.contact}
              </a>
              <div className="tenant-card-footer">
                <span>Tenant since {t.since}</span>
                <Badge tone={statusTone(t.status)}>{t.status}</Badge>
              </div>
              <button
                className="tenant-card-action"
                onClick={() => setSelectedTenant(t)}
              >
                View tenant details <ArrowUpRight size={14} />
              </button>
              {!t.auth_user_id && (
                <button
                  className="tenant-card-action invite-action"
                  onClick={() => inviteTenant(t)}
                >
                  <Mail size={14} /> Send login invitation
                </button>
              )}
            </article>
          ))}
        </div>
        {filtered.length === 0 && (
          <div className="tenant-empty-state">
            <Users size={22} />
            <strong>No tenants match these filters</strong>
            <span>Try another search or payment status.</span>
          </div>
        )}
      </div>
      {(showAddForm || selectedTenant) && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setShowAddForm(false);
            setSelectedTenant(null);
          }}
        >
          {showAddForm ? (
            <form
              className="modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-tenant-title"
              onSubmit={saveTenant}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <div className="eyebrow">Tenant directory</div>
                  <h2 id="add-tenant-title">Add a tenant</h2>
                </div>
                <button
                  type="button"
                  className="more-button"
                  onClick={() => setShowAddForm(false)}
                  aria-label="Close add tenant form"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="modal-copy">
                Add a tenant record now. You can send a sign-in invitation later
                if needed.
              </p>
              <label>
                Full name
                <input
                  required
                  autoFocus
                  value={draft.name}
                  onChange={(event) =>
                    setDraft({ ...draft, name: event.target.value })
                  }
                  placeholder="e.g. Jordan Miller"
                />
              </label>
              <label>
                Email address
                <input
                  required
                  type="email"
                  value={draft.contact}
                  onChange={(event) =>
                    setDraft({ ...draft, contact: event.target.value })
                  }
                  placeholder="tenant@example.com"
                />
              </label>
              <label>
                Property / unit
                <select
                  required
                  value={draft.property_id}
                  onChange={(event) =>
                    setDraft({ ...draft, property_id: event.target.value })
                  }
                >
                  <option value="">Choose a property</option>
                  {propertyRecords
                    .filter((property) => property.status === "Vacant")
                    .map((property) => (
                      <option
                        key={property.id}
                        value={property.id}
                      >
                        {property.address} · {property.house_name}
                      </option>
                    ))}
                </select>
              </label>
              <div className="form-two">
                <label>
                  Tenant since
                  <input
                    required
                    type="date"
                    value={draft.since}
                    onChange={(event) =>
                      setDraft({ ...draft, since: event.target.value })
                    }
                  />
                </label>
                <label>
                  Phone (optional)
                  <input
                    type="tel"
                    value={draft.phone}
                    onChange={(event) =>
                      setDraft({ ...draft, phone: event.target.value })
                    }
                    placeholder="+254 7XX XXX XXX"
                  />
                </label>
              </div>
              {saveError && (
                <div className="form-error" role="alert">
                  <AlertCircle size={15} /> {saveError}
                </div>
              )}
              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setShowAddForm(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={saving}
                >
                  <Plus size={15} /> {saving ? "Saving…" : "Add tenant"}
                </button>
              </div>
            </form>
          ) : (
            <div
              className="modal tenant-detail-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="tenant-detail-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="modal-header">
                <div className="tenant-detail-heading">
                  <span className="avatar">{selectedTenant.initials}</span>
                  <div>
                    <div className="eyebrow">Tenant profile</div>
                    <h2 id="tenant-detail-title">{selectedTenant.name}</h2>
                  </div>
                </div>
                <button
                  className="more-button"
                  onClick={() => setSelectedTenant(null)}
                  aria-label="Close tenant details"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="tenant-detail-modal-list">
                <div>
                  <span>Email</span>
                  <a href={`mailto:${selectedTenant.contact}`}>
                    {selectedTenant.contact}
                  </a>
                </div>
                <div>
                  <span>Property / unit</span>
                  <strong>{selectedTenant.property}</strong>
                </div>
                <div>
                  <span>Tenant since</span>
                  <strong>{selectedTenant.since}</strong>
                </div>
                <div>
                  <span>Payment status</span>
                  <Badge tone={statusTone(selectedTenant.status)}>
                    {selectedTenant.status}
                  </Badge>
                </div>
              </div>
              <div className="modal-actions">
                <a
                  className="button button-primary"
                  href={`mailto:${selectedTenant.contact}?subject=${encodeURIComponent("Harborstone property management")}`}
                >
                  <Mail size={15} /> Email tenant
                </a>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function Payments() {
  const { payments: paymentRows, tenants: tenantRows, user, reloadWorkspace } =
    useWorkspace();
  const [query, setQuery] = useState("");
  const [paymentMonth, setPaymentMonth] = useState(() =>
    new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
  );
  const [showForm, setShowForm] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [draft, setDraft] = useState({
    tenant_id: "",
    payment_date: new Date().toISOString().slice(0, 10),
    rent_month: new Date().toISOString().slice(0, 7) + "-01",
    amount: "",
    method: "Bank transfer",
    status: "paid",
    description: "Rent payment",
  });
  const paymentDate = new Date(`${paymentMonth} 1`);
  const selectedMonth = Number.isNaN(paymentDate.getTime())
    ? new Date().toISOString().slice(0, 7)
    : `${paymentDate.getFullYear()}-${String(paymentDate.getMonth() + 1).padStart(2, "0")}`;
  const monthPayments = paymentRows.filter(
    (payment) => payment.rent_month?.slice(0, 7) === selectedMonth,
  );
  const filtered = monthPayments.filter((p) =>
    `${p.tenant} ${p.property}`.toLowerCase().includes(query.toLowerCase()),
  );
  const monthCollected = monthPayments
    .filter((p) => ["Paid", "Partial"].includes(p.status))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const monthExpected = tenantRows.reduce((sum, tenant) => sum + tenant.monthlyRent, 0);
  const confirmPayment = async () => {
    if (!selectedPayment) return;
    setConfirmingPayment(true);
    setReviewError("");
    try {
      const paymentDate = new Date().toISOString().slice(0, 10);
      const { data, error } = await supabase
        .from("payments")
        .update({ status: "paid", payment_date: paymentDate })
        .eq("id", selectedPayment.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        throw new Error("This payment is no longer pending. Refresh the payment register.");
      }
      setSelectedPayment((payment) => ({
        ...payment,
        status: "Paid",
        payment_date: paymentDate,
        date: formatDate(paymentDate),
      }));
      try {
        await reloadWorkspace();
      } catch {
        setReviewError("Payment confirmed, but the register could not refresh.");
      }
    } catch (error) {
      setReviewError(error.message || "Could not confirm this payment.");
    } finally {
      setConfirmingPayment(false);
    }
  };
  const savePayment = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    try {
      const tenant = tenantRows.find((row) => sameId(row.id, draft.tenant_id));
      if (!tenant) throw new Error("Choose a tenant for this payment.");
      const { error } = await supabase.from("payments").insert({
        manager_id: user.id,
        tenant_id: tenant.id,
        property_id: tenant.property_id,
        rent_month: `${draft.rent_month.slice(0, 7)}-01`,
        payment_date: draft.payment_date || null,
        amount: currencyToNumber(draft.amount),
        method: draft.method,
        status: draft.status,
        description: draft.description.trim() || "Rent payment",
      });
      if (error) throw error;
      await reloadWorkspace();
      setShowForm(false);
      setDraft({
        tenant_id: "",
        payment_date: new Date().toISOString().slice(0, 10),
        rent_month: new Date().toISOString().slice(0, 7) + "-01",
        amount: "",
        method: "Bank transfer",
        status: "paid",
        description: "Rent payment",
      });
    } catch (error) {
      setSaveError(error.message || "Could not save this payment.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <>
      <Header
        title="Payments"
        subtitle="Record rent payments and follow up on outstanding balances."
        onAdd={() => setShowForm(true)}
      />
      <div className="content-body">
        <div className="stats-strip">
          <Stat
            label="Collected this month"
            value={formatKes(monthCollected)}
            detail={`${monthPayments.length} records for ${paymentMonth}`}
            icon="check"
            tone="green"
          />
          <Stat
            label="Pending collection"
            value={formatKes(Math.max(0, monthExpected - monthCollected))}
            detail={`${tenantRows.length} tenant accounts`}
            icon="wallet"
            tone="amber"
          />
          <Stat
            label="Overdue"
            value={formatKes(monthPayments.filter((p) => p.status === "Overdue").reduce((sum, p) => sum + Number(p.amount || 0), 0))}
            detail={`${monthPayments.filter((p) => p.status === "Overdue").length} overdue records`}
            icon="alert"
            tone="red"
          />
        </div>
        <section className="payment-gateway-panel">
          <div>
            <div className="eyebrow">Rent collection · KSh</div>
            <h2>Record a payment received</h2>
            <p>
              Save verified rent receipts to your persistent rental register.
            </p>
          </div>
          <div className="gateway-actions">
            <button className="button button-primary" onClick={() => setShowForm(true)}>
              <Plus size={15} /> Record payment
            </button>
          </div>
        </section>
        <div className="page-toolbar">
          <div className="search-field">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tenant or property"
            />
          </div>
          <div className="toolbar-actions">
            <MonthPicker value={paymentMonth} onChange={setPaymentMonth} />
            <button
              className="filter-button"
              onClick={() =>
                exportCsv(
                  `payments-${selectedMonth}.csv`,
                  ["Tenant", "Property", "Date", "Amount", "Method", "Status"],
                  filtered.map((p) => [
                    p.tenant,
                    p.property,
                    p.date,
                    p.amount,
                    p.method,
                    p.status,
                  ]),
                )
              }
            >
              <Download size={15} /> CSV
            </button>
            <button
              className="filter-button"
              onClick={() =>
                exportPdf(
                  `${paymentMonth} Payments`,
                  ["Tenant", "Property", "Date", "Amount", "Method", "Status"],
                  filtered.map((p) => [
                    p.tenant,
                    p.property,
                    p.date,
                    p.amount,
                    p.method,
                    p.status,
                  ]),
                )
              }
            >
              <FileText size={15} /> PDF
            </button>
            <button
              className="button button-primary"
              onClick={() => setShowForm(true)}
            >
              <Plus size={17} /> Record payment
            </button>
          </div>
        </div>
        <div className="panel table-panel">
          <div className="panel-header">
            <div>
              <h2>Payment register</h2>
              <p>All rent transactions for {paymentMonth}</p>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tenant</th>
                  <th>Property</th>
                  <th>Date received</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.tenant}</strong>
                    </td>
                    <td>{p.property}</td>
                    <td>{p.date}</td>
                    <td>
                      <strong>{p.amount}</strong>
                    </td>
                    <td>{p.method}</td>
                    <td>
                      <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="more-button"
                        aria-label={`View payment for ${p.tenant}`}
                        onClick={() => setSelectedPayment(p)}
                      >
                        <MoreHorizontal size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {filtered.length === 0 && (
          <div className="tenant-empty-state">
            <CreditCard size={22} />
            <strong>No payment records for {paymentMonth}</strong>
            <span>Record a payment to start the persistent ledger.</span>
          </div>
        )}
      </div>
      {showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <form
            className="modal"
            onSubmit={savePayment}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div><div className="eyebrow">Payment register</div><h2>Record rent payment</h2></div>
              <button type="button" className="more-button" onClick={() => setShowForm(false)} aria-label="Close payment form"><X size={18} /></button>
            </div>
            <label>Tenant
              <select required value={draft.tenant_id} onChange={(event) => setDraft({ ...draft, tenant_id: event.target.value })}>
                <option value="">Choose a tenant</option>
                {tenantRows.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name} · {tenant.property}</option>)}
              </select>
            </label>
            <div className="form-two">
              <label>Rent month<input type="month" required value={draft.rent_month.slice(0, 7)} onChange={(event) => setDraft({ ...draft, rent_month: `${event.target.value}-01` })} /></label>
              <label>Payment date<input type="date" value={draft.payment_date} onChange={(event) => setDraft({ ...draft, payment_date: event.target.value })} /></label>
            </div>
            <div className="form-two">
              <label>Amount (KSh)<input required type="number" min="0" step="0.01" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} /></label>
              <label>Payment method<select value={draft.method} onChange={(event) => setDraft({ ...draft, method: event.target.value })}><option>Bank transfer</option><option>M-Pesa</option><option>Pochi la Biashara</option><option>Cash</option><option>Cheque</option><option>Other</option></select></label>
            </div>
            <div className="form-two">
              <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}><option value="paid">Paid</option><option value="partial">Partial</option><option value="overdue">Overdue</option><option value="upcoming">Upcoming</option></select></label>
              <label>Description<input value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
            </div>
            {saveError && <div className="form-error" role="alert"><AlertCircle size={15} /> {saveError}</div>}
            <div className="modal-actions">
              <button type="button" className="button button-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save payment"}</button>
            </div>
          </form>
        </div>
      )}
      {selectedPayment && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedPayment(null)}
        >
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-details-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">Payment record</div>
                <h2 id="payment-details-title">{selectedPayment.tenant}</h2>
              </div>
              <button
                type="button"
                className="more-button"
                onClick={() => setSelectedPayment(null)}
                aria-label="Close payment details"
              >
                <X size={18} />
              </button>
            </div>
            <div className="metric-list">
              <div><span>Property</span><strong>{selectedPayment.property}</strong></div>
              <div><span>Rent month</span><strong>{selectedPayment.monthKey}</strong></div>
              <div><span>Payment date</span><strong>{selectedPayment.date || "Not recorded"}</strong></div>
              <div><span>Amount</span><strong>{selectedPayment.amount}</strong></div>
              <div><span>Method</span><strong>{selectedPayment.method || "Not recorded"}</strong></div>
              {selectedPayment.transaction_reference && (
                <div><span>M-Pesa receipt code</span><strong>{selectedPayment.transaction_reference}</strong></div>
              )}
              <div><span>Status</span><Badge tone={statusTone(selectedPayment.status)}>{selectedPayment.status}</Badge></div>
              <div><span>Description</span><strong>{selectedPayment.description || "Rent payment"}</strong></div>
            </div>
            {reviewError && <div className="form-error" role="alert"><AlertCircle size={15} /> {reviewError}</div>}
            {selectedPayment.status === "Pending" && (
              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => void confirmPayment()}
                  disabled={confirmingPayment}
                >
                  <CheckCircle2 size={15} />
                  {confirmingPayment ? "Confirming…" : "Confirm payment received"}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}

function Utilities() {
  const {
    utilities: utilityRecords,
    tenants: tenantRows,
    user,
    reloadWorkspace,
  } = useWorkspace();
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [draft, setDraft] = useState({
    tenant_id: "",
    billing_month: new Date().toISOString().slice(0, 7) + "-01",
    water: "0",
    electricity: "0",
    waste: "0",
    status: "ready",
  });
  const openUtilityForm = (row) => {
    setSaveError("");
    setDraft(row ? {
      tenant_id: row.tenant_id,
      billing_month: row.billing_month,
      water: String(row.waterValue),
      electricity: String(row.electricityValue),
      waste: String(row.wasteValue),
      status: row.status.toLowerCase(),
    } : {
      tenant_id: "",
      billing_month: new Date().toISOString().slice(0, 7) + "-01",
      water: "0",
      electricity: "0",
      waste: "0",
      status: "ready",
    });
    setEditing(true);
  };
  const saveUtility = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    try {
      const tenant = tenantRows.find((row) => sameId(row.id, draft.tenant_id));
      if (!tenant) throw new Error("Choose a tenant for this utility bill.");
      const { error } = await supabase.from("utilities").upsert({
        manager_id: user.id,
        tenant_id: tenant.id,
        property_id: tenant.property_id,
        billing_month: `${draft.billing_month.slice(0, 7)}-01`,
        water: currencyToNumber(draft.water),
        electricity: currencyToNumber(draft.electricity),
        waste: currencyToNumber(draft.waste),
        status: draft.status,
      }, { onConflict: "tenant_id,billing_month" });
      if (error) throw error;
      await reloadWorkspace();
      setEditing(false);
    } catch (error) {
      setSaveError(error.message || "Could not save utility charges.");
    } finally {
      setSaving(false);
    }
  };
  const notifyTenants = async () => {
    setNotice("Sending utility update notifications…");
    try {
      const billingMonth = new Date().toISOString().slice(0, 7);
      const recipients = utilityRecords.filter(
        (row) => row.tenantEmail && row.billing_month?.slice(0, 7) === billingMonth,
      );
      if (recipients.length === 0) {
        setNotice("No tenant email addresses are available for these records.");
        return;
      }
      const results = await Promise.all(
        recipients.map((row) =>
          sendTenantNotification({
            type: "utilities_updated",
            to: row.tenantEmail,
            tenantName: row.tenant,
            property: row.house,
            message: `Your ${new Date(`${billingMonth}-01T00:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" })} water, electricity and waste charges are now available for ${row.house}.`,
          }),
        ),
      );
      const delivered = results.filter((result) => result.delivered).length;
      setNotice(delivered
        ? `${delivered} utility notifications sent through Resend.`
        : results[0]?.message || "Notifications are not configured.");
    } catch (error) {
      setNotice(`Could not send notifications: ${error.message}`);
    }
  };
  return (
    <>
      <Header
        title="Utilities"
        subtitle="Track water, electricity and waste charges by household."
        onAdd={() => openUtilityForm()}
      />
      <div className="content-body">
        <div className="utility-summary">
          <div>
            <div className="eyebrow">Utility records</div>
            <h2>{utilityRecords.length} utility bills recorded</h2>
            <p>Record each household’s monthly water, electricity and waste charges.</p>
          </div>
          <div className="utility-progress">
            <strong>{tenantRows.length ? Math.round((utilityRecords.length / tenantRows.length) * 100) : 0}%</strong>
            <div className="progress">
              <div style={{ width: `${tenantRows.length ? Math.min(100, (utilityRecords.length / tenantRows.length) * 100) : 0}%` }} />
            </div>
            <span>{utilityRecords.length} bills recorded</span>
          </div>
        </div>
        <section className="notification-panel">
          <div>
            <div className="eyebrow">Tenant notifications</div>
            <h2>Utilities updated?</h2>
            <p>
              Notify affected tenants when new water, electricity or waste
              charges are ready.
            </p>
          </div>
          <div className="gateway-actions">
            <button className="button button-primary" onClick={notifyTenants}>
              <Bell size={15} /> Notify tenants
            </button>
            {notice && <span className="action-status">{notice}</span>}
          </div>
        </section>
        <div className="panel table-panel">
          <div className="panel-header">
            <div>
              <h2>Utility register</h2>
              <p>Charges prepared for tenant statements</p>
            </div>
            <div className="export-actions">
              <button
                className="filter-button"
                onClick={() =>
                  exportCsv(
                    "utility-statements.csv",
                    [
                      "House",
                      "Tenant",
                      "Water",
                      "Electricity",
                      "Waste",
                      "Status",
                    ],
                    utilityRecords.map((r) => [
                      r.house,
                      r.tenant,
                      r.water,
                      r.electricity,
                      r.waste,
                      r.status,
                    ]),
                  )
                }
              >
                <Download size={15} /> CSV
              </button>
              <button
                className="filter-button"
                onClick={() =>
                  exportPdf(
                    "Utility Statements",
                    [
                      "House",
                      "Tenant",
                      "Water",
                      "Electricity",
                      "Waste",
                      "Status",
                    ],
                    utilityRecords.map((r) => [
                      r.house,
                      r.tenant,
                      r.water,
                      r.electricity,
                      r.waste,
                      r.status,
                    ]),
                  )
                }
              >
                <FileText size={15} /> PDF
              </button>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>House</th>
                  <th>Tenant</th>
                  <th>Water</th>
                  <th>Electricity</th>
                  <th>Waste</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {utilityRecords.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.house}</strong>
                    </td>
                    <td>{r.tenant}</td>
                    <td>{r.water}</td>
                    <td>{r.electricity}</td>
                    <td>{r.waste}</td>
                    <td>
                      <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                    </td>
                    <td>
                      <button
                        className="more-button"
                        onClick={() => openUtilityForm(r)}
                      >
                        <Pencil size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {utilityRecords.length === 0 && (
          <div className="tenant-empty-state">
            <Zap size={22} />
            <strong>No utility records yet</strong>
            <span>Add a bill to persist charges for a tenant and month.</span>
          </div>
        )}
      </div>
      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(false)}>
          <form className="modal" onSubmit={saveUtility} onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div><div className="eyebrow">Utility register</div><h2>Record utility charges</h2></div>
              <button type="button" className="more-button" onClick={() => setEditing(false)} aria-label="Close utility form"><X size={18} /></button>
            </div>
            <label>Tenant
              <select required value={draft.tenant_id} onChange={(event) => setDraft({ ...draft, tenant_id: event.target.value })}>
                <option value="">Choose a tenant</option>
                {tenantRows.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name} · {tenant.property}</option>)}
              </select>
            </label>
            <label>Billing month<input required type="month" value={draft.billing_month.slice(0, 7)} onChange={(event) => setDraft({ ...draft, billing_month: `${event.target.value}-01` })} /></label>
            <div className="form-two">
              <label>Water (KSh)<input required type="number" min="0" step="0.01" value={draft.water} onChange={(event) => setDraft({ ...draft, water: event.target.value })} /></label>
              <label>Electricity (KSh)<input required type="number" min="0" step="0.01" value={draft.electricity} onChange={(event) => setDraft({ ...draft, electricity: event.target.value })} /></label>
            </div>
            <div className="form-two">
              <label>Waste (KSh)<input required type="number" min="0" step="0.01" value={draft.waste} onChange={(event) => setDraft({ ...draft, waste: event.target.value })} /></label>
              <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}><option value="ready">Ready</option><option value="pending">Pending</option></select></label>
            </div>
            {saveError && <div className="form-error" role="alert"><AlertCircle size={15} /> {saveError}</div>}
            <div className="modal-actions">
              <button type="button" className="button button-secondary" onClick={() => setEditing(false)}>Cancel</button>
              <button type="submit" className="button button-primary" disabled={saving}>{saving ? "Saving…" : "Save utility bill"}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function SimpleModule({ type }) {
  const isExpenses = type === "expenses";
  const reportPeriod = new Date().toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
  const {
    expenses: expenseRows,
    properties: propertyRows,
    payments: paymentRows,
    tenants: tenantRecords,
    user,
    reloadWorkspace,
  } = useWorkspace();
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({
    title: "",
    property_id: "",
    expense_date: new Date().toISOString().slice(0, 10),
    category: "maintenance",
    amount: "",
    notes: "",
  });
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const beginEdit = (expense) => {
    setEditing(expense.id);
    setDraft({
      title: expense.title,
      property_id: expense.property_id || "",
      expense_date: expense.expense_date,
      category: expense.category,
      amount: String(expense.amountValue),
      notes: expense.notes || "",
    });
  };
  const saveExpense = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError("");
    try {
      const values = {
        title: draft.title.trim(),
        property_id: draft.property_id || null,
        expense_date: draft.expense_date,
        category: draft.category,
        amount: currencyToNumber(draft.amount),
        notes: draft.notes.trim() || null,
      };
      const result = editing === "new"
        ? await supabase.from("expenses").insert({ ...values, manager_id: user.id })
        : await supabase.from("expenses").update(values).eq("id", editing);
      if (result.error) throw result.error;
      await reloadWorkspace();
      setEditing(null);
    } catch (error) {
      setSaveError(error.message || "Could not save this expense.");
    } finally {
      setSaving(false);
    }
  };
  const addExpense = () => {
    setSaveError("");
    setDraft({
      title: "",
      property_id: "",
      expense_date: new Date().toISOString().slice(0, 10),
      category: "maintenance",
      amount: "",
      notes: "",
    });
    setEditing("new");
  };
  const expenseTotal = expenseRows.reduce((sum, row) => sum + row.amountValue, 0);
  const collectedTotal = paymentRows
    .filter((row) => ["Paid", "Partial"].includes(row.status))
    .reduce((sum, row) => sum + Number(row.amount || 0), 0);
  return (
    <>
      <Header
        title={isExpenses ? "Expenses" : "Reports"}
        subtitle={
          isExpenses
            ? "Track repairs, maintenance and property operating costs."
            : "Understand income, occupancy and property performance."
        }
        onAdd={isExpenses ? addExpense : undefined}
      />
      <div className="content-body">
        <div className="report-hero">
          <div>
            <div className="eyebrow">
              {isExpenses ? "Year to date" : reportPeriod}
            </div>
            <h2>
              {isExpenses
                ? `${formatKes(expenseTotal)} spent across your portfolio`
                : "Portfolio performance at a glance"}
            </h2>
            <p>
              {isExpenses
                ? "Keep a clean record of every cost associated with a house."
                : "Review rent collection and occupancy before preparing owner statements."}
            </p>
          </div>
          <div className="report-hero-icon">
            {isExpenses ? <ReceiptText size={26} /> : <BarChart3 size={26} />}
          </div>
        </div>
        <div className="report-grid">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>{isExpenses ? "Recent expenses" : "Monthly snapshot"}</h2>
                <p>
                  {isExpenses
                    ? "Managers can edit every expense record."
                    : "Key financial measures"}
                </p>
              </div>
              {isExpenses && (
                <button
                  className="button button-secondary compact-button"
                  onClick={addExpense}
                >
                  <Plus size={14} /> Add expense
                </button>
              )}
            </div>
            {isExpenses ? (
              <div className="expense-list">
                {expenseRows.map((expense) => (
                  <div key={expense.id}>
                    <span className="expense-icon"><ReceiptText size={16} /></span>
                    <div>
                      <strong>{expense.title}</strong>
                      <span>{expense.detail}</span>
                    </div>
                    <b>{expense.amount}</b>
                    <button
                      className="row-action edit-action"
                      onClick={() => beginEdit(expense)}
                    >
                      <Pencil size={13} /> Edit
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="metric-list">
                <div>
                  <span>Collected</span>
                  <strong>{formatKes(collectedTotal)}</strong>
                  <Badge tone="success">{paymentRows.length} records</Badge>
                </div>
                <div>
                  <span>Operating expenses</span>
                  <strong>{formatKes(expenseTotal)}</strong>
                  <Badge tone="warning">{expenseRows.length} records</Badge>
                </div>
                <div>
                  <span>Net collected</span>
                  <strong>{formatKes(collectedTotal - expenseTotal)}</strong>
                  <Badge tone="success">After expenses</Badge>
                </div>
              </div>
            )}
          </div>
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>{isExpenses ? "Cost by category" : "Quick reports"}</h2>
                <p>
                  {isExpenses
                    ? "Where your budget is going"
                    : "Download ready-to-use summaries"}
                </p>
              </div>
            </div>
            {isExpenses ? (
              <div className="expense-list">
                {expenseRows.map((expense) => (
                  <div key={expense.id}>
                    <span className="expense-icon"><ReceiptText size={16} /></span>
                    <div><strong>{expense.title}</strong><span>{expense.detail}</span></div>
                    <b>{expense.amount}</b>
                  </div>
                ))}
                {expenseRows.length === 0 && <p className="calendar-empty">No expenses recorded yet.</p>}
              </div>
            ) : (
              <div className="metric-list">
                <div><span>Payment records</span><strong>{paymentRows.length}</strong></div>
                <div><span>Properties</span><strong>{propertyRows.length}</strong></div>
              </div>
            )}
            {!isExpenses && (
              <div className="report-links">
                <button onClick={() => exportRentReport(paymentRows)}>
                  <FileText size={16} /> Rent collection report{" "}
                  <ArrowDownLeft size={14} />
                </button>
                <button onClick={() => exportTenantBalances(tenantRecords)}>
                  <ClipboardList size={16} /> Tenant balance report{" "}
                  <ArrowDownLeft size={14} />
                </button>
                <button onClick={() => exportIncomeReport({
                  expected: tenantRecords.reduce((sum, tenant) => sum + Number(propertyRows.find((property) => sameId(property.id, tenant.property_id))?.monthly_rent || 0), 0),
                  collected: collectedTotal,
                  expenses: expenseRows.reduce((sum, expense) => sum + expense.amountValue, 0),
                })}>
                  <BarChart3 size={16} /> Income & expense report{" "}
                  <ArrowDownLeft size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveExpense}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">Manager edit</div>
                <h2>Edit expense</h2>
              </div>
              <button
                type="button"
                className="more-button"
                onClick={() => setEditing(null)}
              >
                <X size={18} />
              </button>
            </div>
            <p className="modal-copy">Save property operating costs in your persistent workspace.</p>
            <label>
              Expense name
              <input
                required
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <div className="form-two">
              <label>Property
                <select value={draft.property_id} onChange={(e) => setDraft({ ...draft, property_id: e.target.value })}>
                  <option value="">Portfolio-wide</option>
                  {propertyRows.map((property) => <option key={property.id} value={property.id}>{property.address} · {property.house_name}</option>)}
                </select>
              </label>
              <label>Date<input required type="date" value={draft.expense_date} onChange={(e) => setDraft({ ...draft, expense_date: e.target.value })} /></label>
            </div>
            <div className="form-two">
              <label>Category<select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}><option value="maintenance">Maintenance</option><option value="utilities">Utilities</option><option value="services">Services</option><option value="other">Other</option></select></label>
              <label>Amount (KSh)<input required type="number" min="0" step="0.01" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} /></label>
            </div>
            <label>Notes (optional)<textarea value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></label>
            {saveError && <div className="form-error" role="alert"><AlertCircle size={15} /> {saveError}</div>}
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button type="submit" className="button button-primary" disabled={saving}>
                <CheckCircle2 size={15} /> {saving ? "Saving…" : "Save expense"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function SettingsPage() {
  const { profile, user, tenants, updateProfile, signOut } = useWorkspace();
  const linkedTenant = tenants.find((tenant) =>
    sameId(tenant.auth_user_id, user.id),
  );
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [email, setEmail] = useState(user.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const saveName = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSavingName(true);
    try {
      const name = fullName.trim();
      if (!name) throw new Error("Enter your name.");
      const { error: updateError } = await supabase.rpc(
        "update_my_profile_name",
        { new_full_name: name },
      );
      if (updateError) throw updateError;
      updateProfile({ ...profile, full_name: name });
      setNotice("Your profile name has been updated.");
    } catch (saveError) {
      setError(saveError.message || "Could not update your profile name.");
    } finally {
      setSavingName(false);
    }
  };

  const saveEmail = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSavingEmail(true);
    try {
      const nextEmail = email.trim().toLowerCase();
      if (!nextEmail) throw new Error("Enter a valid email address.");
      if (nextEmail === user.email?.toLowerCase()) {
        throw new Error("Enter a different email address.");
      }
      const { error: updateError } = await supabase.auth.updateUser({
        email: nextEmail,
      });
      if (updateError) throw updateError;
      setNotice(
        "Check your new email inbox to confirm the address. Your account will keep the current email until confirmation.",
      );
    } catch (saveError) {
      setError(saveError.message || "Could not update your email address.");
    } finally {
      setSavingEmail(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSavingPassword(true);
    try {
      if (!currentPassword) {
        throw new Error("Enter your current password.");
      }
      if (newPassword.length < 8) {
        throw new Error("Use at least 8 characters for your new password.");
      }
      if (newPassword !== confirmPassword) {
        throw new Error("New password and confirmation do not match.");
      }
      if (currentPassword === newPassword) {
        throw new Error("Choose a new password different from your current one.");
      }

      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (verifyError) {
        throw new Error("The current password is incorrect.");
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) throw updateError;
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice("Your password has been updated.");
    } catch (saveError) {
      setError(saveError.message || "Could not update your password.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <>
      <Header
        title="Settings"
        subtitle="Manage your sign-in details and rental account."
      />
      <div className="content-body">
        {error && (
          <div className="form-error" role="alert">
            <AlertCircle size={15} /> {error}
          </div>
        )}
        {notice && (
          <div className="form-notice" role="status">
            {notice}
          </div>
        )}
        <section className="panel table-panel">
          <div className="panel-header">
            <div>
              <h2>Account details</h2>
              <p>
                Signed in as {user.email} ·{" "}
                {profile.role === "manager" ? "Property manager" : "Tenant"}
              </p>
            </div>
          </div>
          <form className="settings-form" onSubmit={saveName}>
            <label>
              Full name
              <input
                required
                maxLength={120}
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
              />
            </label>
            <button className="button button-primary" disabled={savingName}>
              {savingName ? "Saving…" : "Save name"}
            </button>
          </form>
          {profile.role === "tenant" && (
            <div className="settings-account-status">
              <strong>Rental account linking</strong>
              <p>
                {linkedTenant
                  ? `Linked to ${linkedTenant.property}.`
                  : "Not linked yet. Ask your manager to add your tenant record using your confirmed email address."}
              </p>
            </div>
          )}
        </section>

        <section className="panel table-panel">
          <div className="panel-header">
            <div>
              <h2>Sign-in email</h2>
              <p>
                Changing your email requires confirmation from the new address.
              </p>
            </div>
          </div>
          <form className="settings-form" onSubmit={saveEmail}>
            <label>
              Email address
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <button className="button button-primary" disabled={savingEmail}>
              {savingEmail ? "Sending…" : "Update email"}
            </button>
          </form>
        </section>

        <section className="panel table-panel">
          <div className="panel-header">
            <div>
              <h2>Password</h2>
              <p>Verify your current password, then enter and confirm a new one.</p>
            </div>
          </div>
          <form
            className="settings-form settings-password-form"
            onSubmit={savePassword}
          >
            <label>
              Current password
              <input
                required
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </label>
            <label>
              New password
              <input
                required
                minLength={8}
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </label>
            <label>
              Confirm new password
              <input
                required
                minLength={8}
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </label>
            <button className="button button-primary" disabled={savingPassword}>
              {savingPassword ? "Saving…" : "Update password"}
            </button>
          </form>
        </section>

        <section className="panel table-panel settings-signout">
          <div>
            <h2>Sign out</h2>
            <p>End this session on this device.</p>
          </div>
          <button className="button button-secondary" onClick={signOut}>
            <LogOut size={15} /> Sign out
          </button>
        </section>
      </div>
    </>
  );
}

function Login({ onLogin, onSignUp, onGoogleLogin, onResetPassword }) {
  const [selectedRole, setSelectedRole] = useState("manager");
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      if (isSigningUp) {
        const emailConfirmationRequired = await onSignUp(
          fullName,
          email,
          password,
          selectedRole,
        );
        if (emailConfirmationRequired) {
          setNotice(
            selectedRole === "tenant"
              ? "Your tenant account is registered. Confirm your email, then sign in. Your manager can link your rental record using this email."
              : "Your manager account is registered. Check your email to confirm your address before signing in.",
          );
          setIsSigningUp(false);
          setPassword("");
        }
      } else {
        await onLogin(email, password, selectedRole);
      }
    } catch (loginError) {
      setError(loginError.message || (isSigningUp ? "Unable to create your account." : "Unable to sign in."));
    } finally {
      setSubmitting(false);
    }
  };
  const continueWithGoogle = async () => {
    setError("");
    setNotice("");
    setGoogleSubmitting(true);
    try {
      await onGoogleLogin(selectedRole);
    } catch (loginError) {
      setError(loginError.message || "Could not start Google sign-in.");
      setGoogleSubmitting(false);
    }
  };
  return (
    <div className="login-shell">
      <div className="login-brand">
        <div className="brand-mark">
          <Building2 size={22} />
        </div>
        <span>Harborstone</span>
      </div>
      <div className="login-card">
        <div className="login-intro">
          <div className="eyebrow">Private property management</div>
          <h1>
            {isSigningUp
              ? `Create your ${selectedRole} account`
              : `${selectedRole === "manager" ? "Manager" : "Tenant"} sign in`}
          </h1>
          <p>
            {isSigningUp
              ? selectedRole === "tenant"
                ? "Register directly. Your manager can link your rental details after you confirm your email."
                : "Set up a secure account for your property workspace."
              : "Choose your account type to access your rental records."}
          </p>
        </div>
        <div className="role-toggle" aria-label="Choose account type">
          <button
            type="button"
            className={selectedRole === "manager" ? "active" : ""}
            aria-pressed={selectedRole === "manager"}
            onClick={() => {
              setSelectedRole("manager");
              setError("");
              setNotice("");
            }}
          >
            <Building2 size={14} />{" "}
            {isSigningUp ? "Manager" : "Manager login"}
          </button>
          <button
            type="button"
            className={selectedRole === "tenant" ? "active" : ""}
            aria-pressed={selectedRole === "tenant"}
            onClick={() => {
              setSelectedRole("tenant");
              setError("");
              setNotice("");
            }}
          >
            <Home size={14} />{" "}
            {isSigningUp ? "Tenant" : "Tenant login"}
          </button>
        </div>
        <form onSubmit={submit}>
          {isSigningUp && (
            <label>
              Full name
              <input
                required
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              required
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <div className="password-wrap">
              <input
                required
                type={show ? "text" : "password"}
                autoComplete={isSigningUp ? "new-password" : "current-password"}
                minLength={isSigningUp ? 8 : undefined}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? "Hide" : "Show"}
              </button>
            </div>
          </label>
          {error && (
            <div className="form-error">
              <AlertCircle size={15} />
              {error}
            </div>
          )}
          {notice && <div className="form-notice" role="status">{notice}</div>}
          {!isSigningUp && <div className="form-options">
            <button
              type="button"
              className="link-button"
              disabled={!email || submitting}
              onClick={async () => {
                setError("");
                setNotice("");
                try {
                  await onResetPassword(email);
                  setNotice("Password reset email sent. Check your inbox.");
                } catch (resetError) {
                  setError(resetError.message || "Unable to send reset email.");
                }
              }}
            >
              Forgot password?
            </button>
          </div>}
          <button
            className="button button-primary button-wide"
            type="submit"
            disabled={submitting}
          >
            {submitting
              ? isSigningUp ? "Creating account…" : "Signing in…"
              : isSigningUp
                ? `Create ${selectedRole} account`
                  : `Sign in as ${selectedRole}`} <ArrowUpRight size={16} />
          </button>
        </form>
        <div className="auth-divider"><span>or</span></div>
        <button
          type="button"
          className="button button-google button-wide"
          onClick={() => void continueWithGoogle()}
          disabled={submitting || googleSubmitting}
        >
          <span className="google-mark" aria-hidden="true">G</span>
          {googleSubmitting
            ? "Connecting to Google…"
            : `Continue with Google as ${selectedRole}`}
        </button>
        <div className="login-note">
          <KeyRound size={14} />
          {isSigningUp
            ? selectedRole === "tenant"
              ? "Tenant details stay private until your manager links your record."
              : "Use your manager account to manage your rental workspace."
            : selectedRole === "manager"
              ? "Sign in with your property manager account."
              : "Tenant accounts can be registered directly."}
        </div>
        <button
          type="button"
          className="auth-mode-toggle"
          onClick={() => {
            setIsSigningUp((current) => !current);
            setError("");
            setNotice("");
          }}
        >
          {isSigningUp
            ? "Already have an account? Sign in"
            : selectedRole === "tenant"
              ? "New tenant? Create an account"
              : "New to Harborstone? Create an account"}
        </button>
      </div>
      <div className="login-footer">
        Harborstone Property Management · Internal system
      </div>
    </div>
  );
}

function SetInitialPassword({ onComplete }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await onComplete(password);
    } catch (passwordError) {
      setError(passwordError.message || "Could not set your password.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="login-shell">
      <div className="login-brand">
        <div className="brand-mark"><Building2 size={22} /></div>
        <span>Harborstone</span>
      </div>
      <div className="login-card">
        <div className="login-intro">
          <div className="eyebrow">Secure your account</div>
          <h1>Create your password</h1>
          <p>Set a password before opening your tenant workspace.</p>
        </div>
        <form onSubmit={submit}>
          <label>New password<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <label>Confirm password<input required minLength={8} type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label>
          {error && <div className="form-error" role="alert"><AlertCircle size={15} /> {error}</div>}
          <button className="button button-primary button-wide" type="submit" disabled={saving}>{saving ? "Saving…" : "Set password"}</button>
        </form>
      </div>
    </div>
  );
}

function TenantPortal({ onSignOut, settingsOpen, onCloseSettings }) {
  const {
    profile,
    user,
    properties: propertyRows,
    tenants: tenantRows,
    payments: paymentRows,
    utilities: utilityRows,
    maintenanceRequests,
    reloadWorkspace,
    navigateToPage,
    workspaceError,
  } = useWorkspace();
  const tenant = tenantRows.find((row) =>
    sameId(row.auth_user_id, user.id),
  );
  const property = propertyRows.find((row) =>
    sameId(row.id, tenant?.property_id),
  );
  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7);
  const tenantPayments = paymentRows.filter((row) =>
    sameId(row.tenant_id, tenant?.id),
  );
  const tenantUtilities = utilityRows.filter(
    (row) => sameId(row.tenant_id, tenant?.id),
  );
  const tenantMaintenanceRequests = maintenanceRequests.filter(
    (row) => sameId(row.tenant_id, tenant?.id),
  );
  const currentPayments = tenantPayments.filter(
    (row) => row.rent_month?.slice(0, 7) === currentMonth,
  );
  const currentUtilities = tenantUtilities.find(
    (row) => row.billing_month?.slice(0, 7) === currentMonth,
  );
  const monthlyRent = Number(property?.monthly_rent || 0);
  const water = currentUtilities?.waterValue || 0;
  const electricity = currentUtilities?.electricityValue || 0;
  const waste = currentUtilities?.wasteValue || 0;
  const amountDue = monthlyRent + water + electricity + waste;
  const paidThisMonth = currentPayments.reduce(
    (sum, row) =>
      sum +
      (["Paid", "Partial"].includes(row.status) ? Number(row.amount || 0) : 0),
    0,
  );
  const latestPayment = currentPayments[0];
  const paymentStatus = latestPayment
    ? latestPayment.status
    : "No payment record";
  const managerContact = import.meta.env.VITE_MANAGER_EMAIL;
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);
  const [maintenanceDraft, setMaintenanceDraft] = useState("");
  const [maintenanceError, setMaintenanceError] = useState("");
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const refreshRecords = async () => {
    setRefreshing(true);
    setRefreshError("");
    try {
      await reloadWorkspace();
    } catch (error) {
      setRefreshError(error.message || "Could not refresh your rental records.");
    } finally {
      setRefreshing(false);
    }
  };
  const [deletingRequest, setDeletingRequest] = useState("");
  const deleteMaintenanceRequest = async (request) => {
    if (!window.confirm("Delete this finished request? It will also be removed for your manager.")) return;
    setDeletingRequest(request.id);
    setMaintenanceError("");
    try {
      const { data, error } = await supabase
        .from("maintenance_requests")
        .delete()
        .eq("id", request.id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("This request could not be deleted. Only finished requests can be removed.");
      await reloadWorkspace();
    } catch (error) {
      setRefreshError(error.message || "Could not delete this request.");
    } finally {
      setDeletingRequest("");
    }
  };
  const submitMaintenanceRequest = async (event) => {
    event.preventDefault();
    if (!tenant || !property) return;
    setSubmittingRequest(true);
    setMaintenanceError("");
    try {
      const { error } = await supabase.from("maintenance_requests").insert({
        manager_id: tenant.manager_id,
        tenant_id: tenant.id,
        property_id: property.id,
        message: maintenanceDraft.trim(),
      });
      if (error) throw error;
      await reloadWorkspace();
      setMaintenanceDraft("");
      setShowMaintenanceForm(false);
    } catch (error) {
      setMaintenanceError(error.message || "Could not submit your request.");
    } finally {
      setSubmittingRequest(false);
    }
  };
  if (settingsOpen) {
    return (
      <div className="tenant-portal">
        <div className="tenant-portal-top">
          <div className="login-brand static">
            <div className="brand-mark"><Building2 size={19} /></div>
            <span>Harborstone</span>
          </div>
          <button
            type="button"
            className="button button-secondary"
            onClick={onCloseSettings}
          >
            <ChevronLeft size={15} /> Back to rental portal
          </button>
        </div>
        <SettingsPage />
      </div>
    );
  }
  if (!tenant || !property)
    return (
      <div className="login-shell">
        <div className="login-card">
          <div className="eyebrow">Tenant account</div>
          <h1>Rental account not linked</h1>
          <p>
            Your tenant account is registered. Once your property manager adds
            your tenant record using this verified email address, it will link
            automatically and your rental details will appear here.
          </p>
          <button
            className="button button-primary"
            onClick={() => navigateToPage("settings")}
          >
            <Settings size={15} /> Account settings
          </button>
          <button className="button button-secondary" onClick={onSignOut}><LogOut size={15} /> Sign out</button>
        </div>
      </div>
    );
  return (
    <div className="tenant-portal">
      <div className="tenant-portal-top">
        <div className="login-brand static">
          <div className="brand-mark">
            <Building2 size={19} />
          </div>
          <span>Harborstone</span>
        </div>
        <div className="tenant-portal-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => void refreshRecords()}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing…" : "Refresh records"}
          </button>
          {managerContact && <a className="button button-secondary" href={`mailto:${managerContact}?subject=${encodeURIComponent("Property maintenance")}`}><Mail size={15} /> Contact manager</a>}
          <ProfileMenu onSignOut={onSignOut} />
        </div>
      </div>
      <div className="tenant-portal-inner">
        {(refreshError || workspaceError) && (
          <div className="form-error" role="alert">
            <AlertCircle size={15} />
            {refreshError || workspaceError}
          </div>
        )}
        <section className="tp-hero">
          <div className="tp-hero-copy">
            <div className="tp-eyebrow">Tenant account</div>
            <h1>Welcome back, {(profile.full_name || tenant.name || "").split(" ")[0]}</h1>
            <p>
              <Home size={14} /> {property.address} · {property.houseName}
            </p>
          </div>
          <div className="tp-hero-balance">
            <span>{now.toLocaleDateString("en-GB", { month: "long" })} balance due</span>
            <strong>{formatKes(Math.max(0, amountDue - paidThisMonth))}</strong>
            <div className="tp-hero-meta">
              <Badge tone={statusTone(paymentStatus)}>{paymentStatus}</Badge>
              <small>
                {latestPayment?.payment_date
                  ? `Last payment ${formatDate(latestPayment.payment_date)}`
                  : "No payment recorded this month"}
              </small>
            </div>
            <a className="button tp-pay-cta" href="#pay-rent">
              <Wallet size={15} /> Pay rent now
            </a>
          </div>
        </section>
        <div className="tp-stats">
          <div>
            <span>Monthly rent</span>
            <strong>{formatKes(monthlyRent)}</strong>
          </div>
          <div>
            <span>Paid this month</span>
            <strong>{formatKes(paidThisMonth)}</strong>
          </div>
          <div>
            <span>Total due this month</span>
            <strong>{formatKes(amountDue)}</strong>
          </div>
          <div>
            <span>Lease ends</span>
            <strong>{formatDate(tenant.lease_end || property.lease_end)}</strong>
          </div>
        </div>
        <div className="tp-layout">
          <div className="tp-main" id="pay-rent">
            <PayOnlineBox
              tenantId={tenant.id}
              totalDue={Math.max(0, amountDue - paidThisMonth)}
              onPaymentSuccess={refreshRecords}
            />
          </div>
          <aside className="tp-side">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>Charges breakdown</h2>
                <p>Rent and household charges</p>
              </div>
            </div>
            <div className="tenant-breakdown">
              <div>
                <span>Monthly rent</span>
                <b>{formatKes(monthlyRent)}</b>
              </div>
              <div>
                <span>Water</span>
                <b>{formatKes(water)}</b>
              </div>
              <div>
                <span>Electricity</span>
                <b>{formatKes(electricity)}</b>
              </div>
              <div>
                <span>Waste service</span>
                <b>{formatKes(waste)}</b>
              </div>
            </div>
          </div>
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>Your rental home</h2>
                <p>Lease and property details</p>
              </div>
              <Home size={19} color="#5d8794" />
            </div>
            <div className="tenant-detail-list">
              <div>
                <span>Address</span>
                <strong>
                  {property.address}
                  <br />
                  {property.houseName}
                </strong>
              </div>
              <div>
                <span>Lease started</span>
                <strong>{tenant.since || "Not recorded"}</strong>
              </div>
              <div>
                <span>Lease ends</span>
                <strong>{formatDate(tenant.lease_end || property.lease_end)}</strong>
              </div>
              <div>
                <span>Monthly rent</span>
                <strong>{formatKes(monthlyRent)}</strong>
              </div>
              <div>
                <span>Property manager</span>
                {managerContact ? <a href={`mailto:${managerContact}`}>{managerContact}</a> : <strong>Contact information not configured</strong>}
              </div>
            </div>
          </div>
          </aside>
        </div>
        <div className="panel tenant-statement">
          <div className="panel-header">
            <div>
              <h2>Payment history</h2>
              <p>Only your account information is shown here.</p>
            </div>
            <button
              className="filter-button"
              onClick={() =>
                exportPdf(
                  "Tenant payment statement",
                  ["Date", "Description", "Method", "Amount", "Status"],
                  tenantPayments.map((payment) => [
                    payment.date,
                    payment.description,
                    payment.method,
                    payment.amount,
                    payment.status,
                  ]),
                )
              }
            >
              <FileText size={15} /> Download statement
            </button>
          </div>
          <div className="tenant-history">
            {tenantPayments.map((payment) => (
              <div key={payment.id}>
                <span className="history-date">{payment.date}</span>
                <strong>{payment.description}</strong>
                <span>{payment.method}</span>
                <b>{payment.amount}</b>
                <Badge tone={statusTone(payment.status)}>{payment.status}</Badge>
              </div>
            ))}
            {tenantPayments.length === 0 && <p className="calendar-empty">No payment history has been recorded yet.</p>}
          </div>
        </div>
        <RecordsCalendar
          records={tenantPayments.map((payment) => ({
            ...payment,
            date: payment.calendarDate,
            description: payment.description || "Rent payment",
          }))}
          audience="tenant"
        />
        <div className="panel tenant-statement">
          <div className="panel-header">
            <div>
              <h2>Utility history</h2>
              <p>Charges recorded for your rental home.</p>
            </div>
          </div>
          <div className="tenant-history">
            {tenantUtilities.map((utility) => (
              <div key={utility.id}>
                <span className="history-date">
                  {formatDate(utility.billing_month)}
                </span>
                <strong>
                  Water {utility.water} · Electricity {utility.electricity} ·
                  Waste {utility.waste}
                </strong>
                <span>{utility.status}</span>
                <b>
                  {formatKes(
                    utility.waterValue +
                      utility.electricityValue +
                      utility.wasteValue,
                  )}
                </b>
                <Badge tone={statusTone(utility.status)}>{utility.status}</Badge>
              </div>
            ))}
            {tenantUtilities.length === 0 && (
              <p className="calendar-empty">No utility charges recorded yet.</p>
            )}
          </div>
        </div>
        <div className="panel tenant-maintenance">
          <div className="panel-header">
            <div>
              <h2>Maintenance requests</h2>
              <p>
                Report an issue at your rental home and keep track of it here.
              </p>
            </div>
            <button
              className="button button-primary"
              onClick={() => setShowMaintenanceForm(true)}
            >
              <Plus size={15} /> New request
            </button>
          </div>
          {tenantMaintenanceRequests.length === 0 ? (
            <div className="tenant-maintenance-empty">
              <CheckCircle2 size={17} />
              <span>You have no open requests.</span>
            </div>
          ) : (
            <div className="tenant-request-list">
              {tenantMaintenanceRequests.map((request) => (
                <div key={request.id}>
                  <span className="tenant-request-icon">
                    <ClipboardList size={16} />
                  </span>
                  <div>
                    <strong>{request.message}</strong>
                    <span>Submitted {request.date}</span>
                  </div>
                    <Badge tone={request.status === "resolved" ? "success" : request.status === "in_progress" ? "warning" : "neutral"}>{request.status.replace("_", " ")}</Badge>
                  {["resolved", "cancelled"].includes(request.status) && (
                    <button
                      type="button"
                      className="filter-button danger"
                      disabled={deletingRequest === request.id}
                      onClick={() => void deleteMaintenanceRequest(request)}
                    >
                      <Trash2 size={14} /> {deletingRequest === request.id ? "Deleting…" : "Delete"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {showMaintenanceForm && (
        <div
          className="modal-backdrop"
          onClick={() => setShowMaintenanceForm(false)}
        >
          <form
            className="modal"
            onSubmit={submitMaintenanceRequest}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <div className="eyebrow">Your rental home</div>
                <h2>Request maintenance</h2>
              </div>
              <button
                type="button"
                className="more-button"
                onClick={() => setShowMaintenanceForm(false)}
                aria-label="Close maintenance request form"
              >
                <X size={18} />
              </button>
            </div>
            <p className="modal-copy">Describe the issue and it will be sent securely to your property manager.</p>
            <label>
              What needs attention?
              <textarea
                required
                autoFocus
                rows={4}
                maxLength={500}
                value={maintenanceDraft}
                onChange={(event) => setMaintenanceDraft(event.target.value)}
                placeholder="Describe the issue and where it is happening."
              />
            </label>
            {maintenanceError && <div className="form-error" role="alert"><AlertCircle size={15} /> {maintenanceError}</div>}
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setShowMaintenanceForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="button button-primary" disabled={submittingRequest}>
                <ClipboardList size={15} /> {submittingRequest ? "Submitting…" : "Submit request"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authError, setAuthError] = useState("");
  const [passwordRecoveryRequired, setPasswordRecoveryRequired] = useState(false);
  const [workspace, setWorkspace] = useState(null);
  const workspaceRequestId = useRef(0);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState("");
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("harborstone-theme") === "dark",
  );
  const [page, setPage] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!supabaseConfigured) {
      setAuthLoading(false);
      return undefined;
    }
    let mounted = true;
    const loadProfile = async (sessionUser) => {
      if (!sessionUser) {
        if (mounted) {
          setUser(null);
          setProfile(null);
          setWorkspace(null);
        }
        return;
      }
      if (mounted) {
        setUser(sessionUser);
        setAuthError("");
      }
      if (
        sessionUser.app_metadata?.provider === "google" &&
        ["manager", "tenant"].includes(
          sessionStorage.getItem("harborstone-google-role"),
        )
      ) {
        const requestedRole = sessionStorage.getItem(
          "harborstone-google-role",
        );
        try {
          const { error: roleError } = await supabase.rpc(
            "complete_google_sign_in",
            { requested_role: requestedRole },
          );
          if (roleError) {
            console.warn("Google role setup failed:", roleError.message);
          }
        } catch (roleSetupError) {
          console.warn("Google role setup failed:", roleSetupError);
        } finally {
          sessionStorage.removeItem("harborstone-google-role");
        }
      }
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", sessionUser.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        throw new Error(
          "Your account profile is missing. Apply the latest Supabase migrations, then try signing in again.",
        );
      }
      if (data.role === "tenant") {
        const { error: tenantRecordError } = await supabase.rpc(
          "ensure_signed_in_tenant_record",
        );
        if (tenantRecordError) {
          throw new Error(
            `Could not register your tenant profile with the manager: ${tenantRecordError.message}`,
          );
        }
      }
      if (mounted) setProfile(data);
    };
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        return loadProfile(data.session?.user || null);
      })
      .catch((error) => {
        if (mounted) setAuthError(error.message);
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setPasswordRecoveryRequired(true);
      if (event === "SIGNED_OUT") {
        setPage("dashboard");
        void loadProfile(null);
        return;
      }
      if (session?.user) {
        window.setTimeout(() => {
          void loadProfile(session.user).catch((error) => {
            if (mounted) setAuthError(error.message);
          });
        }, 0);
      }
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshWorkspace = async () => {
    if (!user || !profile) return;
    const requestId = ++workspaceRequestId.current;
    setWorkspaceLoading(true);
    setWorkspaceError("");
    try {
      const nextWorkspace = await loadWorkspace(supabase, profile, user.id);
      if (requestId === workspaceRequestId.current) {
        setWorkspace(nextWorkspace);
      }
    } catch (error) {
      const message = `Could not load rental records: ${error.message}`;
      if (requestId === workspaceRequestId.current) {
        setWorkspaceError(message);
      }
      throw new Error(message, { cause: error });
    } finally {
      if (requestId === workspaceRequestId.current) {
        setWorkspaceLoading(false);
      }
    }
  };

  // Keep payments live: M-Pesa and card confirmations arrive from the server
  // after the tenant has left the page, so refresh quietly while the tab is open.
  useEffect(() => {
    if (!user || !profile) return undefined;
    let stopped = false;
    const quietRefresh = async () => {
      if (document.visibilityState !== "visible") return;
      const requestId = ++workspaceRequestId.current;
      try {
        const next = await loadWorkspace(supabase, profile, user.id);
        if (!stopped && requestId === workspaceRequestId.current) setWorkspace(next);
      } catch {
        /* keep showing the last good data */
      }
    };
    const timer = window.setInterval(quietRefresh, 20000);
    document.addEventListener("visibilitychange", quietRefresh);
    if (new URLSearchParams(window.location.search).has("payment")) void quietRefresh();
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", quietRefresh);
    };
  }, [user?.id, profile?.id, profile?.role]);

  const registerProperty = (property) => {
    setWorkspace((currentWorkspace) => {
      if (!currentWorkspace) return currentWorkspace;
      const properties = [
        ...currentWorkspace.properties.filter(
          (row) => !sameId(row.id, property.id),
        ),
        mapPropertyRow(property),
      ].sort((left, right) => left.address.localeCompare(right.address));
      return { ...currentWorkspace, properties };
    });
  };

  const registerTenantAssignment = (tenant) => {
    setWorkspace((currentWorkspace) => {
      if (!currentWorkspace) return currentWorkspace;
      const property = currentWorkspace.properties.find(
        (row) => sameId(row.id, tenant.property_id),
      );
      if (!property) return currentWorkspace;
      const registeredTenant = {
        ...tenant,
        id: tenant.id,
        name: tenant.name || tenant.full_name,
        initials: tenant.initials || initials(tenant.full_name || tenant.name),
        contact: tenant.contact || tenant.email,
        property_id: tenant.property_id,
        property: `${property.address} · ${property.houseName}`,
        monthlyRent: Number(property.monthly_rent || 0),
        since: tenant.since || formatDate(tenant.lease_start),
        status: tenant.status || "No payment record",
      };
      const tenants = [
        ...currentWorkspace.tenants.filter(
          (row) => !sameId(row.id, tenant.id),
        ),
        registeredTenant,
      ];
      const properties = currentWorkspace.properties.map((row) =>
        mapPropertyRow(row, tenants),
      );
      return { ...currentWorkspace, tenants, properties };
    });
  };

  useEffect(() => {
    if (!user || !profile) return;
    let active = true;
    let refreshTimeout;
    const refreshIfVisible = () => {
      if (active && document.visibilityState === "visible") {
        window.clearTimeout(refreshTimeout);
        refreshTimeout = window.setTimeout(() => {
          void refreshWorkspace().catch(() => {});
        }, 250);
      }
    };
    void refreshWorkspace().catch(() => {});
    const interval = window.setInterval(refreshIfVisible, 30_000);
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);
    const channelTables = [
      "properties",
      "tenants",
      "payments",
      "utilities",
      "expenses",
      "maintenance_requests",
    ];
    let channel = supabase.channel(`workspace:${user.id}`);
    for (const table of channelTables) {
      channel = channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        refreshIfVisible,
      );
    }
    channel.subscribe();
    return () => {
      active = false;
      workspaceRequestId.current += 1;
      window.clearInterval(interval);
      window.clearTimeout(refreshTimeout);
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
      void supabase.removeChannel(channel);
    };
  }, [user?.id, profile?.id, profile?.role]);

  const signIn = async (email, password, expectedRole) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    const { data: nextProfile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profileError) throw profileError;
    if (!nextProfile) {
      await supabase.auth.signOut();
      throw new Error(
        "The account has no rental profile yet. Apply the latest Supabase migrations, then sign up again or contact support.",
      );
    }
    if (nextProfile.role !== expectedRole) {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        throw new Error(
          `This account is registered as a ${nextProfile.role}. Sign out and choose the matching account type. Could not sign out automatically: ${signOutError.message}`,
        );
      }
      throw new Error(
        `This account is registered as a ${nextProfile.role}. Choose "${nextProfile.role === "manager" ? "Manager" : "Tenant"}" and try again.`,
      );
    }
    if (nextProfile.role === "tenant") {
      const { error: tenantRecordError } = await supabase.rpc(
        "ensure_signed_in_tenant_record",
      );
      if (tenantRecordError) {
        throw new Error(
          `Could not register your tenant profile with the manager: ${tenantRecordError.message}`,
        );
      }
    }
    setUser(data.user);
    setProfile(nextProfile);
    setPage("dashboard");
    setAuthError("");
  };

  const signInWithGoogle = async (role) => {
    sessionStorage.setItem("harborstone-google-role", role);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) {
      sessionStorage.removeItem("harborstone-google-role");
      throw error;
    }
  };

  const signUpAccount = async (fullName, email, password, role) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          account_type: role,
        },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) throw error;
    if (!data.session) return true;
    if (!data.user) {
      throw new Error("Supabase returned a session without an account. Try signing in or contact your administrator.");
    }

    const { data: newProfile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profileError) throw profileError;
    if (!newProfile || newProfile.role !== role) {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        throw new Error(`Your ${role} profile could not be loaded, and sign-out failed: ${signOutError.message}`);
      }
      throw new Error(`Your account was created but its ${role} profile could not be loaded. Apply the Supabase sign-up migrations and try again.`);
    }
    if (newProfile.role === "tenant") {
      const { error: tenantRecordError } = await supabase.rpc(
        "ensure_signed_in_tenant_record",
      );
      if (tenantRecordError) {
        throw new Error(
          `Your account was created, but the manager could not receive your tenant profile: ${tenantRecordError.message}`,
        );
      }
    }
    setUser(data.user);
    setProfile(newProfile);
    setPage("dashboard");
    setAuthError("");
    return false;
  };

  const resetPassword = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    if (error) throw error;
  };

  const completeTenantSetup = async (password) => {
    const { data, error } = await supabase.auth.updateUser({
      password,
      data: { must_set_password: false },
    });
    if (error) throw error;
    setUser(data.user);
    setPasswordRecoveryRequired(false);
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(`Could not sign out: ${error.message}`);
  };

  if (!supabaseConfigured)
    return (
      <div className="login-shell">
        <div className="login-brand">
          <div className="brand-mark">
            <Building2 size={22} />
          </div>
          <span>Harborstone</span>
        </div>
        <div className="login-card setup-card">
          <div className="eyebrow">Database setup required</div>
          <h1>Connect your rental workspace</h1>
          <p>
            Create a Supabase project, apply the SQL migration, then copy the
            project URL and publishable key into your local <code>.env</code>.
          </p>
          <ol>
            <li>
              Apply every SQL migration in{" "}
              <code>supabase/migrations</code> in timestamp order, including the
              latest data-sync migration.
            </li>
            <li>
              Set <code>VITE_SUPABASE_URL</code> and{" "}
              <code>VITE_SUPABASE_ANON_KEY</code>.
            </li>
            <li>
              Set the server-only <code>SUPABASE_SERVICE_ROLE_KEY</code> in{" "}
              <code>.env</code>, then restart the app.
            </li>
          </ol>
        </div>
        <div className="login-footer">
          Rental data appears after your manager signs in and enters it.
        </div>
      </div>
    );
  if (authLoading)
    return (
      <div className="login-shell">
        <div className="login-card">
          <p>Connecting securely to Supabase…</p>
        </div>
      </div>
    );
  if (authError)
    return (
      <div className="login-shell">
        <div className="login-card setup-card">
          <div className="form-error">
            <AlertCircle size={15} />
            {authError}
          </div>
          <button className="button button-secondary" onClick={signOut}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </div>
    );
  if (!user || !profile)
    return (
      <Login
        onLogin={signIn}
        onSignUp={signUpAccount}
        onGoogleLogin={signInWithGoogle}
        onResetPassword={resetPassword}
      />
    );
  if (passwordRecoveryRequired || user.user_metadata?.must_set_password)
    return <SetInitialPassword onComplete={completeTenantSetup} />;
  if (!workspace)
    return (
      <div className="login-shell">
        <div className="login-card">
          {workspaceError ? (
            <>
              <div className="form-error">
                <AlertCircle size={15} />
                {workspaceError}
              </div>
              <button
                className="button button-primary"
                onClick={() => void refreshWorkspace().catch(() => {})}
              >
                Retry loading records
              </button>
              <button className="button button-secondary" onClick={signOut}>
                Sign out
              </button>
            </>
          ) : (
            <p>Loading your rental records…</p>
          )}
        </div>
      </div>
    );
  const workspaceContext = {
    ...workspace,
    user,
    profile,
    updateProfile: setProfile,
    signOut,
    navigateToPage: setPage,
    openMobileNavigation: () => setMobileOpen(true),
    reloadWorkspace: refreshWorkspace,
    registerProperty,
    registerTenantAssignment,
    workspaceError,
    workspaceLoading,
  };
  if (profile.role === "tenant")
    return (
      <WorkspaceContext.Provider value={workspaceContext}>
        <TenantPortal
          onSignOut={signOut}
          settingsOpen={page === "settings"}
          onCloseSettings={() => setPage("dashboard")}
        />
      </WorkspaceContext.Provider>
    );
  const pageTitle = navItems.find((n) => n.id === page)?.label || "Dashboard";
  const render =
    page === "dashboard" ? (
      <Dashboard setPage={setPage} onAdd={() => setPage("properties")} />
    ) : page === "analytics" ? (
      <Analytics />
    ) : page === "properties" ? (
      <Properties />
    ) : page === "tenants" ? (
      <Tenants />
    ) : page === "payments" ? (
      <Payments />
    ) : page === "utilities" ? (
      <Utilities />
    ) : page === "settings" ? (
      <SettingsPage />
    ) : (
      <SimpleModule type={page} />
    );
  return (
    <WorkspaceContext.Provider value={workspaceContext}>
    <div className={`app-shell ${darkMode ? "dark-mode" : ""}`}>
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">
            <Building2 size={19} />
          </div>
          <div>
            <strong>Harborstone</strong>
            <small>Property management</small>
          </div>
          <button
            className="close-sidebar"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>
        <div className="sidebar-section">
          <span className="sidebar-label">Workspace</span>
          <nav>
            {navItems.map((item) => {
              const I = item.icon;
              return (
                <button
                  key={item.id}
                  className={page === item.id ? "nav-item active" : "nav-item"}
                  onClick={() => {
                    setPage(item.id);
                    setMobileOpen(false);
                  }}
                >
                  <I size={18} />
                  <span>{item.label}</span>
                  {item.id === "payments" && (
                    <em>
                      {workspace.payments.filter((payment) =>
                        ["Partial", "Overdue"].includes(payment.status),
                      ).length}
                    </em>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <Sparkles size={17} />
            <div>
              <strong>Workspace status</strong>
              <small>{workspace.maintenanceRequests.length} maintenance requests</small>
            </div>
            <ArrowUpRight size={14} />
          </div>
          <button
            className={page === "settings" ? "nav-item active" : "nav-item"}
            onClick={() => {
              setPage("settings");
              setMobileOpen(false);
            }}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
          <button
            className="nav-item"
            onClick={signOut}
          >
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
          <button
            className="nav-item"
            onClick={() => {
              const next = !darkMode;
              setDarkMode(next);
              localStorage.setItem(
                "harborstone-theme",
                next ? "dark" : "light",
              );
            }}
          >
            <span className="theme-icon">
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </span>
            <span>{darkMode ? "Light mode" : "Dark mode"}</span>
          </button>
          <div className="sidebar-user">
            <span className="avatar avatar-sm">
              {(profile.full_name || user.email || "PM")
                .split(/\s+/)
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <div>
              <strong>{profile.full_name || user.email}</strong>
              <small>Property manager</small>
            </div>
            <MoreHorizontal size={16} />
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="sidebar-scrim"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <main className="main-content">
        {workspaceError && (
          <div className="workspace-sync-error" role="alert">
            <AlertCircle size={15} />
            <span>
              {workspaceError} Showing the last successfully loaded data.
            </span>
            <button
              type="button"
              className="button button-secondary"
              disabled={workspaceLoading}
              onClick={() => void refreshWorkspace().catch(() => {})}
            >
              {workspaceLoading ? "Refreshing…" : "Retry"}
            </button>
          </div>
        )}
        {render}
      </main>
    </div>
    </WorkspaceContext.Provider>
  );
}

const hot = import.meta.hot;
const root = hot?.data.root ?? createRoot(document.getElementById("root"));
root.render(<App />);

if (hot) hot.dispose((data) => (data.root = root));


export function PayOnlineBox({ tenantId, totalDue, onPaymentSuccess }) {
  const [amount, setAmount] = useState(String(totalDue));
  const [receiptCode, setReceiptCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    setAmount(String(totalDue));
  }, [totalDue]);

  const [phone, setPhone] = useState("");
  const [stkLoading, setStkLoading] = useState(false);

  const payWithMpesa = async () => {
    setStkLoading(true);
    setMessage(null);
    try {
      const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.access_token) {
        throw new Error("Your session has expired. Sign in again to pay.");
      }
      const result = await apiRequest(
        "/api/tenant-payments/stk",
        {
          tenantId,
          phone,
          amount: Number(amount),
          rentMonth: `${new Date().toISOString().slice(0, 7)}-01`,
        },
        session.access_token,
      );
      setMessage({ type: "success", text: result.message });
      // The M-Pesa callback updates Supabase; poll until it lands.
      for (let attempt = 0; attempt < 12; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 5000));
        await onPaymentSuccess();
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Could not start the M-Pesa payment.",
      });
    } finally {
      setStkLoading(false);
    }
  };

  const payWithCard = async () => {
    setStkLoading(true);
    setMessage(null);
    try {
      const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.access_token) {
        throw new Error("Your session has expired. Sign in again to pay.");
      }
      const result = await apiRequest(
        "/api/tenant-payments/stripe",
        {
          tenantId,
          amount: Number(amount),
          rentMonth: `${new Date().toISOString().slice(0, 7)}-01`,
        },
        session.access_token,
      );
      window.location.href = result.checkoutUrl;
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Could not start the card payment.",
      });
      setStkLoading(false);
    }
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const { data: { session }, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.access_token) {
        throw new Error("Your session has expired. Sign in again to submit a payment.");
      }
      await apiRequest(
        "/api/tenant-payments",
        {
          tenantId,
          amount: Number(amount),
          rentMonth: `${new Date().toISOString().slice(0, 7)}-01`,
          transactionReference: receiptCode,
        },
        session.access_token,
      );
      await onPaymentSuccess();
      setMessage({
        type: "success",
        text: "Payment receipt submitted. It is pending manager verification and will appear in your payment history.",
      });
      setReceiptCode("");
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Could not submit the payment receipt.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel tenant-payment-panel">
      <div className="panel-header">
        <div>
          <h2>Pay your rent</h2>
          <p>Choose how you would like to pay. Payments are recorded automatically.</p>
        </div>
        <Wallet size={19} color="#5d8794" />
      </div>
      <div className="tp-pay-amount">
        <label>
          Amount to pay (KSh)
          <input
            type="number"
            min="1"
            step="1"
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
      </div>
      <div className="tp-pay-options">
        <div className="tp-pay-option">
          <div className="tp-pay-option-head">
            <span className="tp-pay-icon mpesa"><Wallet size={16} /></span>
            <div>
              <strong>M-Pesa</strong>
              <small>Get a prompt on your phone and enter your PIN</small>
            </div>
          </div>
          <label>
            M-Pesa phone number
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0712 345 678"
            />
          </label>
          <button
            className="button button-primary"
            type="button"
            onClick={payWithMpesa}
            disabled={stkLoading || loading || !phone || Number(amount) < 1}
          >
            {stkLoading ? "Waiting for M-Pesa…" : "Pay with M-Pesa"}
          </button>
        </div>
        <div className="tp-pay-option">
          <div className="tp-pay-option-head">
            <span className="tp-pay-icon card"><CreditCard size={16} /></span>
            <div>
              <strong>Card</strong>
              <small>Visa or Mastercard, secured by Stripe</small>
            </div>
          </div>
          <button
            className="button"
            type="button"
            onClick={payWithCard}
            disabled={stkLoading || loading || Number(amount) < 1}
          >
            <CreditCard size={15} /> Pay by card
          </button>
        </div>
      </div>
      {message && (
        <div
          className={message.type === "error" ? "form-error" : "form-notice"}
          role={message.type === "error" ? "alert" : "status"}
        >
          {message.text}
        </div>
      )}
      <details className="tp-manual">
        <summary>Already paid with Pochi la Biashara? Submit your receipt</summary>
        <div className="tenant-payment-recipient">
          <div><span>Business name</span><strong>Peter Musalia</strong></div>
          <div><span>Pochi number</span><strong>+254 722 841 867</strong></div>
        </div>
        <p className="modal-copy">
          Send your payment to this number in M-Pesa, then enter the receipt
          code. Your manager will verify it and it stays pending until then.
        </p>
        <form className="tenant-payment-form" onSubmit={submitPayment}>
          <label>
            M-Pesa receipt code
            <input
              required
              minLength={6}
              maxLength={20}
              autoCapitalize="characters"
              value={receiptCode}
              onChange={(event) => setReceiptCode(event.target.value.toUpperCase())}
              placeholder="e.g. QX12345678"
            />
          </label>
          <button
            className="button"
            type="submit"
            disabled={loading || Number(amount) <= 0}
          >
            {loading ? "Submitting receipt…" : "Submit receipt for verification"}
          </button>
        </form>
      </details>
    </section>
  );
}