import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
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
import "./styles.css";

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
function exportRentReport() {
  exportPdf(
    "Rent Collection Report",
    ["Tenant", "Property", "Date", "Amount", "Method", "Status"],
    payments.map((p) => [
      p.tenant,
      p.property,
      p.date,
      p.amount,
      p.method,
      p.status,
    ]),
  );
}
function exportTenantBalances() {
  exportCsv(
    "tenant-balances.csv",
    ["Tenant", "Property", "Status"],
    tenants.map((t) => [t.name, t.property, t.status]),
  );
}
function exportIncomeReport() {
  exportPdf(
    "Income and Expense Report",
    ["Metric", "Value"],
    [
      ["Expected rent", "KSh 5,900"],
      ["Collected", "KSh 3,260"],
      ["Operating expenses", "KSh 642"],
      ["Net collected", "KSh 2,618"],
    ],
  );
}

function MonthPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const months = ["September 2026", "August 2026", "July 2026", "June 2026"];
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

async function apiRequest(path, body) {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return await response.json();
  } catch {
    return {
      demo: true,
      message:
        "API is not running. Start the app with npm run dev:all for Stripe and Resend connections.",
    };
  }
}
function RentCheckoutButton({ amountCents, email, tenantId, propertyId }) {
  const [status, setStatus] = useState("");
  const startCheckout = async () => {
    setStatus("Preparing secure checkout…");
    const result = await apiRequest("/api/create-checkout-session", {
      amountCents,
      email,
      tenantId,
      propertyId,
      description: "Residential rent payment",
      currency: "kes",
    });
    if (result.checkoutUrl) window.location.href = result.checkoutUrl;
    else setStatus(result.message || "Demo checkout ready.");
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

function Header({ title, subtitle, onMenu, onAdd }) {
  return (
    <header className="topbar">
      <button
        className="mobile-menu"
        onClick={onMenu}
        aria-label="Open navigation"
      >
        <Menu size={21} />
      </button>
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="topbar-actions">
        <button
          className="icon-button notification"
          aria-label="Notifications"
          onClick={() => alert("You have 3 workspace notifications.")}
        >
          <Bell size={19} />
          <span>3</span>
        </button>
        <button
          className="profile-chip"
          onClick={() => alert("Signed in as Alex Smith · Property manager")}
        >
          <span className="avatar avatar-sm">AS</span>
          <span className="profile-copy">
            <strong>Alex Smith</strong>
            <small>Property manager</small>
          </span>
          <ChevronDown size={15} />
        </button>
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
  const [month, setMonth] = useState("September 2026");
  const collected = 3260;
  const pending = 2640;
  const total = collected + pending;
  const collectedPct = Math.round((collected / total) * 100);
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
            value="KSh 5,900"
            detail={`For ${month}`}
            icon="wallet"
            tone="blue"
          />
          <Stat
            label="Collected rent"
            value="KSh 3,260"
            detail={`${collectedPct}% collected`}
            icon="check"
            tone="green"
          />
          <Stat
            label="Pending balances"
            value="KSh 2,640"
            detail="2 accounts need follow-up"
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
              <Badge tone="neutral">
                KSh {total.toLocaleString()} expected
              </Badge>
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
                  <div className="bar-value collected-value">KSh 3,260</div>
                  <div
                    className="analytics-bar collected-bar"
                    style={{ height: "54%" }}
                  />
                  <strong>Collected</strong>
                </div>
                <div className="comparison-group">
                  <div className="bar-value pending-value">KSh 2,640</div>
                  <div
                    className="analytics-bar pending-bar"
                    style={{ height: "44%" }}
                  />
                  <strong>Pending</strong>
                </div>
              </div>
            </div>
            <div className="analytics-summary">
              <div>
                <span className="dot dot-blue" />
                <span>Collected rent</span>
                <strong>KSh 3,260</strong>
              </div>
              <div>
                <span className="dot dot-amber" />
                <span>Pending balances</span>
                <strong>KSh 2,640</strong>
              </div>
              <div>
                <span className="dot dot-gray" />
                <span>Expected rent</span>
                <strong>KSh 5,900</strong>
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
              <div>
                <div>
                  <strong>14 Willow · House 01</strong>
                  <span>Jordan Miller</span>
                </div>
                <b>KSh 1,240</b>
                <Badge tone="success">Paid</Badge>
              </div>
              <div>
                <div>
                  <strong>14 Willow · House 02</strong>
                  <span>Amina Okafor</span>
                </div>
                <b>KSh 700</b>
                <Badge tone="warning">Partial</Badge>
              </div>
              <div>
                <div>
                  <strong>9 Cedar · House 02</strong>
                  <span>Leo Martinez</span>
                </div>
                <b>KSh 0</b>
                <Badge tone="danger">Pending</Badge>
              </div>
              <div>
                <div>
                  <strong>28 Parkview · House 01</strong>
                  <span>Grace Chen</span>
                </div>
                <b>KSh 1,320</b>
                <Badge tone="success">Paid</Badge>
              </div>
            </div>
          </section>
        </div>
        <section className="panel analytics-insight">
          <div className="insight-mark">
            <AlertCircle size={18} />
          </div>
          <div>
            <strong>Follow-up recommendation</strong>
            <p>
              Pending balances total KSh 2,640. Contact Amina Okafor about the
              partial balance and Leo Martinez about the overdue rent.
            </p>
          </div>
          <button
            className="text-button"
            onClick={() => alert("Opening payment follow-up list.")}
          >
            Open follow-up list <ArrowUpRight size={15} />
          </button>
        </section>
      </div>
    </>
  );
}

function Dashboard({ setPage, onAdd }) {
  const [period, setPeriod] = useState("September 2026");
  return (
    <>
      <Header
        title="Good morning, Alex"
        subtitle="Here is your portfolio overview for September 2026."
        onAdd={onAdd}
      />
      <div className="content-body dashboard-body">
        <div className="dashboard-toolbar">
          <div className="eyebrow">Portfolio overview</div>
          <MonthPicker value={period} onChange={setPeriod} />
        </div>
        <section className="stats-grid">
          <Stat
            label="Total properties"
            value="5"
            detail="4 occupied · 1 vacant"
            icon="home"
            tone="blue"
          />
          <Stat
            label="Expected rent"
            value="KSh 5,900"
            detail="For September 2026"
            icon="wallet"
            tone="green"
          />
          <Stat
            label="Collected so far"
            value="KSh 3,260"
            detail="55.3% of expected rent"
            icon="check"
            tone="teal"
          />
          <Stat
            label="Outstanding"
            value="KSh 2,640"
            detail="2 payments need attention"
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
              <strong>KSh 3,260</strong>
              <span>of KSh 5,900 expected</span>
              <span className="positive">
                <ArrowUpRight size={13} /> 8.4% vs last month
              </span>
            </div>
            <div className="progress">
              <div style={{ width: "55.3%" }} />
            </div>
            <div className="progress-meta">
              <span>55.3% collected</span>
              <span>Due by 05 Sep</span>
            </div>
            <div className="mini-rows">
              <div>
                <span>Paid in full</span>
                <strong>KSh 2,560</strong>
                <em>2 tenants</em>
              </div>
              <div>
                <span>Partial payment</span>
                <strong>KSh 700</strong>
                <em>1 tenant</em>
              </div>
              <div>
                <span>Outstanding</span>
                <strong>KSh 2,640</strong>
                <em>2 tenants</em>
              </div>
            </div>
          </div>
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>Occupancy</h2>
                <p>Current property status</p>
              </div>
              <button className="more-button">
                <MoreHorizontal size={18} />
              </button>
            </div>
            <div className="occupancy-wrap">
              <div className="donut">
                <div>
                  <strong>80%</strong>
                  <span>occupied</span>
                </div>
              </div>
              <div className="legend">
                <div>
                  <i className="dot dot-blue" />
                  <span>Occupied</span>
                  <strong>4 houses</strong>
                </div>
                <div>
                  <i className="dot dot-gray" />
                  <span>Vacant</span>
                  <strong>1 house</strong>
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
              <div className="attention-row">
                <span className="attention-icon amber">
                  <Wallet size={16} />
                </span>
                <div>
                  <strong>Amina Okafor</strong>
                  <span>Partial payment · 14 Willow Crescent H02</span>
                </div>
                <b>KSh 480 due</b>
                <button className="row-action">Remind</button>
              </div>
              <div className="attention-row">
                <span className="attention-icon red">
                  <AlertCircle size={16} />
                </span>
                <div>
                  <strong>Leo Martinez</strong>
                  <span>September rent overdue · 9 Cedar Lane H02</span>
                </div>
                <b>KSh 1,110 due</b>
                <button className="row-action">Contact</button>
              </div>
            </div>
          </div>
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>Upcoming dates</h2>
                <p>Important property events</p>
              </div>
              <button className="more-button">
                <MoreHorizontal size={18} />
              </button>
            </div>
            <div className="upcoming-list">
              <div>
                <span className="date-box">
                  <b>15</b>
                  <small>SEP</small>
                </span>
                <div>
                  <strong>Water readings due</strong>
                  <span>4 properties · Utility cycle</span>
                </div>
              </div>
              <div>
                <span className="date-box">
                  <b>30</b>
                  <small>SEP</small>
                </span>
                <div>
                  <strong>Lease renewal</strong>
                  <span>Leo Martinez · 9 Cedar Lane</span>
                </div>
              </div>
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
          <PropertyTable compact />
        </section>
      </div>
    </>
  );
}

function PropertyTable({ compact = false, rows: customRows, onEdit }) {
  const rows = customRows || (compact ? properties.slice(0, 4) : properties);
  return (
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
            <tr key={row.code}>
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
                  className="more-button"
                  onClick={() =>
                    onEdit
                      ? onEdit(row)
                      : alert(`Property record for ${row.address}`)
                  }
                >
                  <MoreHorizontal size={17} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Properties() {
  const [query, setQuery] = useState("");
  const [propertyRows, setPropertyRows] = useState(
    properties.map((p) => ({
      ...p,
      houseName: p.houseName || p.unit,
      purpose: p.purpose || "Residential rental",
    })),
  );
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({
    address: "",
    houseName: "",
    tenant: "",
    purpose: "Residential rental",
    rent: "KSh 0",
  });
  const filtered = propertyRows.filter((p) =>
    `${p.address} ${p.houseName} ${p.tenant} ${p.purpose}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const openEditor = (row) => {
    setEditing(row.code);
    setDraft({
      address: row.address,
      houseName: row.houseName || row.unit,
      tenant: row.tenant,
      purpose: row.purpose || "Residential rental",
      rent: row.rent,
    });
  };
  const addProperty = () => {
    const code = `HS-${String(propertyRows.length + 1).padStart(3, "0")}`;
    setEditing(code);
    setDraft({
      address: "",
      houseName: "House 01",
      tenant: "No tenant assigned",
      purpose: "Residential rental",
      rent: "KSh 0",
    });
  };
  const saveProperty = (e) => {
    e.preventDefault();
    if (editing && propertyRows.some((p) => p.code === editing))
      setPropertyRows(
        propertyRows.map((p) =>
          p.code === editing ? { ...p, ...draft, unit: draft.houseName } : p,
        ),
      );
    else
      setPropertyRows([
        {
          code: editing,
          ...draft,
          unit: draft.houseName,
          status: draft.tenant === "No tenant assigned" ? "Vacant" : "Occupied",
          lease: "—",
        },
        ...propertyRows,
      ]);
    setEditing(null);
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
            <button className="filter-button">
              All status <ChevronDown size={15} />
            </button>
            <button className="button button-primary" onClick={addProperty}>
              <Plus size={17} /> Add house
            </button>
          </div>
        </div>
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
                  {propertyRows.some((p) => p.code === editing)
                    ? "Edit house and client"
                    : "Add house"}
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
              Update the house name, client and what the rental is for.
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
              Client / tenant
              <input
                required
                value={draft.tenant}
                onChange={(e) => setDraft({ ...draft, tenant: e.target.value })}
                placeholder="Client or tenant name"
              />
            </label>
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
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button type="submit" className="button button-primary">
                <CheckCircle2 size={15} /> Save house
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function Tenants() {
  const [query, setQuery] = useState("");
  const [tenantFilter, setTenantFilter] = useState("All tenants");
  const [tenantRecords, setTenantRecords] = useState(() =>
    tenants.map((tenant) => ({ ...tenant, id: tenant.name })),
  );
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [draft, setDraft] = useState({
    name: "",
    contact: "",
    property: "",
    since: "",
    status: "Up to date",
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
    const newTenant = {
      ...draft,
      id: `tenant-${Date.now()}`,
      initials: draft.name
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    };
    setTenantRecords((current) => [newTenant, ...current]);
    setDraft({
      name: "",
      contact: "",
      property: "",
      since: "",
      status: "Up to date",
    });
    setShowAddForm(false);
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
                Add a tenant to this local workspace. Their record will appear
                in the tenant directory immediately.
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
                  value={draft.property}
                  onChange={(event) =>
                    setDraft({ ...draft, property: event.target.value })
                  }
                >
                  <option value="">Choose a property</option>
                  {properties
                    .filter((property) => property.status === "Occupied")
                    .map((property) => (
                      <option
                        key={property.code}
                        value={`${property.address} · ${property.unit}`}
                      >
                        {property.address} · {property.unit}
                      </option>
                    ))}
                </select>
              </label>
              <div className="form-two">
                <label>
                  Tenant since
                  <input
                    required
                    value={draft.since}
                    onChange={(event) =>
                      setDraft({ ...draft, since: event.target.value })
                    }
                    placeholder="e.g. Oct 2026"
                  />
                </label>
                <label>
                  Payment status
                  <select
                    value={draft.status}
                    onChange={(event) =>
                      setDraft({ ...draft, status: event.target.value })
                    }
                  >
                    <option>Up to date</option>
                    <option>Partial payment</option>
                    <option>Overdue</option>
                  </select>
                </label>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setShowAddForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button button-primary">
                  <Plus size={15} /> Add tenant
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
  const [query, setQuery] = useState("");
  const [paymentMonth, setPaymentMonth] = useState("September 2026");
  const [paymentMethod, setPaymentMethod] = useState("Stripe Checkout");
  const [notice, setNotice] = useState("");
  const filtered = payments.filter((p) =>
    `${p.tenant} ${p.property}`.toLowerCase().includes(query.toLowerCase()),
  );
  const sendReminder = async () => {
    setNotice("Sending rent reminder…");
    const result = await sendTenantNotification({
      type: "rent_due",
      to: "jordan.miller@email.com",
      tenantName: "Jordan Miller",
      property: "14 Willow Crescent · House 01",
      dueDate: "05 October 2026",
      amount: "KSh 1,240.00",
    });
    setNotice(
      result.delivered
        ? "Rent reminder sent through Resend."
        : result.message || "Demo reminder prepared.",
    );
  };
  return (
    <>
      <Header
        title="Payments"
        subtitle="Record rent payments and follow up on outstanding balances."
        onAdd={() =>
          alert("Payment form is ready to connect to your database.")
        }
      />
      <div className="content-body">
        <div className="stats-strip">
          <Stat
            label="Collected this month"
            value="KSh 3,260"
            detail="55.3% of expected"
            icon="check"
            tone="green"
          />
          <Stat
            label="Pending collection"
            value="KSh 1,590"
            detail="2 tenants"
            icon="wallet"
            tone="amber"
          />
          <Stat
            label="Overdue"
            value="KSh 1,110"
            detail="Leo Martinez"
            icon="alert"
            tone="red"
          />
        </div>
        <section className="payment-gateway-panel">
          <div>
            <div className="eyebrow">Online rent collection · KSh</div>
            <h2>Choose how the tenant pays</h2>
            <p>
              Use Stripe Checkout, M-Pesa, Pochi la Biashara, bank transfer or
              cash.
            </p>
          </div>
          <div className="gateway-actions">
            <select
              className="payment-method-select"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option>Stripe Checkout</option>
              <option>M-Pesa</option>
              <option>Pochi la Biashara</option>
              <option>Bank transfer</option>
              <option>Cash</option>
            </select>
            <PaymentMethodButton
              method={paymentMethod}
              amountCents={124000}
              email="jordan.miller@email.com"
              tenantId="tenant-jordan"
              propertyId="HS-001"
            />
            <button className="button button-secondary" onClick={sendReminder}>
              <Bell size={15} /> Send due reminder
            </button>
            {notice && <span className="action-status">{notice}</span>}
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
                  "payments-september-2026.csv",
                  ["Tenant", "Property", "Date", "Amount", "Method", "Status"],
                  payments.map((p) => [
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
                  "September 2026 Payments",
                  ["Tenant", "Property", "Date", "Amount", "Method", "Status"],
                  payments.map((p) => [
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
              onClick={() =>
                alert("Payment form is ready to connect to your database.")
              }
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
                  <tr key={p.tenant}>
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
                        className="more-button"
                        onClick={() => alert(`Payment record for ${p.tenant}`)}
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
      </div>
    </>
  );
}

function Utilities() {
  const [notice, setNotice] = useState("");
  const notifyTenants = async () => {
    setNotice("Preparing utility update notifications…");
    const results = await Promise.all(
      utilityRows.map((row) =>
        sendTenantNotification({
          type: "utilities_updated",
          to: `${row.tenant.toLowerCase().replace(" ", ".")}@email.com`,
          tenantName: row.tenant,
          property: row.house,
          message: `Your September water, electricity and waste charges are now available for ${row.house}.`,
        }),
      ),
    );
    const delivered = results.filter((result) => result.delivered).length;
    setNotice(
      delivered
        ? `${delivered} utility notifications sent through Resend.`
        : "Demo notifications prepared. Configure Resend to send real email.",
    );
  };
  return (
    <>
      <Header
        title="Utilities"
        subtitle="Track water, electricity and waste charges by household."
        onAdd={() =>
          alert("Utility reading form is ready to connect to your database.")
        }
      />
      <div className="content-body">
        <div className="utility-summary">
          <div>
            <div className="eyebrow">September utility cycle</div>
            <h2>Readings are due by 15 September</h2>
            <p>3 of 4 occupied houses have current readings entered.</p>
          </div>
          <div className="utility-progress">
            <strong>75%</strong>
            <div className="progress">
              <div style={{ width: "75%" }} />
            </div>
            <span>3 / 4 complete</span>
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
                    utilityRows.map((r) => [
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
                    utilityRows.map((r) => [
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
                {utilityRows.map((r) => (
                  <tr key={r.house}>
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
                        onClick={() => alert(`Utility record for ${r.tenant}`)}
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
      </div>
    </>
  );
}

function SimpleModule({ type }) {
  const isExpenses = type === "expenses";
  const [expenses, setExpenses] = useState([
    {
      id: 1,
      title: "Plumbing repair",
      detail: "14 Willow Crescent · 04 Sep 2026",
      amount: "KSh 286.40",
      icon: <Settings size={16} />,
    },
    {
      id: 2,
      title: "Common area lighting",
      detail: "9 Cedar Lane · 28 Aug 2026",
      amount: "KSh 148.20",
      icon: <Lightbulb size={16} />,
    },
    {
      id: 3,
      title: "Waste service",
      detail: "Portfolio-wide · 01 Sep 2026",
      amount: "KSh 72.00",
      icon: <Trash2 size={16} />,
    },
  ]);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ title: "", detail: "", amount: "" });
  const beginEdit = (expense) => {
    setEditing(expense.id);
    setDraft({
      title: expense.title,
      detail: expense.detail,
      amount: expense.amount,
    });
  };
  const saveExpense = (e) => {
    e.preventDefault();
    setExpenses(
      expenses.map((item) =>
        item.id === editing ? { ...item, ...draft } : item,
      ),
    );
    setEditing(null);
  };
  const addExpense = () => {
    const item = {
      id: Date.now(),
      title: "New maintenance expense",
      detail: "New property · Today",
      amount: "KSh 0.00",
      icon: <ReceiptText size={16} />,
    };
    setExpenses([item, ...expenses]);
    beginEdit(item);
  };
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
              {isExpenses ? "Year to date" : "September 2026"}
            </div>
            <h2>
              {isExpenses
                ? "KSh 2,184.60 spent across your portfolio"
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
                {expenses.map((expense) => (
                  <div key={expense.id}>
                    <span className="expense-icon">{expense.icon}</span>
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
                  <span>Expected rent</span>
                  <strong>KSh 5,900</strong>
                  <Badge tone="neutral">September</Badge>
                </div>
                <div>
                  <span>Collected</span>
                  <strong>KSh 3,260</strong>
                  <Badge tone="success">55.3%</Badge>
                </div>
                <div>
                  <span>Operating expenses</span>
                  <strong>KSh 642</strong>
                  <Badge tone="warning">10.9%</Badge>
                </div>
                <div>
                  <span>Net collected</span>
                  <strong>KSh 2,618</strong>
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
            <div className="bar-chart">
              <div>
                <span>Maintenance</span>
                <i style={{ height: "76%" }} />
                <b>KSh 1,042</b>
              </div>
              <div>
                <span>Utilities</span>
                <i style={{ height: "48%" }} />
                <b>KSh 658</b>
              </div>
              <div>
                <span>Services</span>
                <i style={{ height: "31%" }} />
                <b>KSh 382</b>
              </div>
              <div>
                <span>Other</span>
                <i style={{ height: "18%" }} />
                <b>KSh 102</b>
              </div>
            </div>
            {!isExpenses && (
              <div className="report-links">
                <button onClick={exportRentReport}>
                  <FileText size={16} /> Rent collection report{" "}
                  <ArrowDownLeft size={14} />
                </button>
                <button onClick={exportTenantBalances}>
                  <ClipboardList size={16} /> Tenant balance report{" "}
                  <ArrowDownLeft size={14} />
                </button>
                <button onClick={exportIncomeReport}>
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
            <p className="modal-copy">
              Update the expense details. Changes are kept in this local
              workspace.
            </p>
            <label>
              Expense name
              <input
                required
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label>
              Property and date
              <input
                required
                value={draft.detail}
                onChange={(e) => setDraft({ ...draft, detail: e.target.value })}
              />
            </label>
            <label>
              Amount
              <input
                required
                value={draft.amount}
                onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button type="submit" className="button button-primary">
                <CheckCircle2 size={15} /> Save changes
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function Login({ onLogin }) {
  const [show, setShow] = useState(false);
  const [role, setRole] = useState("manager");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const submit = (e) => {
    e.preventDefault();
    setError("");
    onLogin(role, remember);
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
          <h1>Welcome back</h1>
          <p>Sign in to manage your houses, tenants and payments.</p>
        </div>
        <div className="role-toggle">
          <button
            className={role === "manager" ? "active" : ""}
            onClick={() => setRole("manager")}
            type="button"
          >
            <ShieldCheck size={15} /> Manager
          </button>
          <button
            className={role === "tenant" ? "active" : ""}
            onClick={() => setRole("tenant")}
            type="button"
          >
            <User size={15} /> Tenant
          </button>
        </div>
        <form onSubmit={submit}>
          <label>
            Email or username
            <input
              required
              type="text"
              placeholder={
                role === "tenant" ? "tenant@email.com" : "alex.smith"
              }
            />
          </label>
          <label>
            Password
            <div className="password-wrap">
              <input
                required
                type={show ? "text" : "password"}
                placeholder="Enter your password"
              />
              <button type="button" onClick={() => setShow(!show)}>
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
          <div className="form-options">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />{" "}
              Remember me
            </label>
            <button
              type="button"
              className="link-button"
              onClick={() =>
                setError(
                  "Password reset instructions would be sent to your email.",
                )
              }
            >
              Forgot password?
            </button>
          </div>
          <button className="button button-primary button-wide" type="submit">
            Sign in <ArrowUpRight size={16} />
          </button>
        </form>
        <div className="login-note">
          <KeyRound size={14} /> Your information is private and only visible to
          your account.
        </div>
      </div>
      <div className="login-footer">
        Harborstone Property Management · Internal system
      </div>
    </div>
  );
}

function TenantPortal({ onSignOut }) {
  const [tenantPaymentMethod, setTenantPaymentMethod] =
    useState("Stripe Checkout");
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);
  const [maintenanceRequests, setMaintenanceRequests] = useState([]);
  const [maintenanceDraft, setMaintenanceDraft] = useState("");
  const submitMaintenanceRequest = (event) => {
    event.preventDefault();
    setMaintenanceRequests((requests) => [
      {
        id: Date.now(),
        message: maintenanceDraft.trim(),
        date: new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      },
      ...requests,
    ]);
    setMaintenanceDraft("");
    setShowMaintenanceForm(false);
  };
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
          <a
            className="button button-secondary"
            href="mailto:alex.smith@email.com?subject=Property%20maintenance"
          >
            <Mail size={15} /> Contact manager
          </a>
          <button className="button button-secondary" onClick={onSignOut}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </div>
      <div className="tenant-portal-inner">
        <div className="eyebrow">Tenant account</div>
        <h1>Welcome back, Jordan</h1>
        <p className="tenant-welcome">
          Your rental information for 14 Willow Crescent · House 01.
        </p>
        <div className="tenant-portal-grid">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>September balance</h2>
                <p>Rent and household charges</p>
              </div>
              <Badge tone="success">Up to date</Badge>
            </div>
            <div className="tenant-balance">
              <strong>KSh 1,364.40</strong>
              <span>Paid on 02 Sep 2026</span>
            </div>
            <div className="tenant-pay-row">
              <div className="tenant-payment-methods">
                <select
                  className="payment-method-select"
                  value={tenantPaymentMethod}
                  onChange={(e) => setTenantPaymentMethod(e.target.value)}
                >
                  <option>Stripe Checkout</option>
                  <option>M-Pesa</option>
                  <option>Pochi la Biashara</option>
                  <option>Bank transfer</option>
                  <option>Cash</option>
                </select>
                <PaymentMethodButton
                  amountCents={136440}
                  email="jordan.miller@email.com"
                  tenantId="tenant-jordan"
                  propertyId="HS-001"
                  method={tenantPaymentMethod}
                />
              </div>
            </div>
            <div className="tenant-breakdown">
              <div>
                <span>Monthly rent</span>
                <b>KSh 1,240.00</b>
              </div>
              <div>
                <span>Water</span>
                <b>KSh 38.00</b>
              </div>
              <div>
                <span>Electricity</span>
                <b>KSh 68.40</b>
              </div>
              <div>
                <span>Waste service</span>
                <b>KSh 18.00</b>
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
                  14 Willow Crescent
                  <br />
                  House 01
                </strong>
              </div>
              <div>
                <span>Lease ends</span>
                <strong>31 October 2026</strong>
              </div>
              <div>
                <span>Property manager</span>
                <a href="mailto:alex.smith@email.com">Alex Smith</a>
              </div>
            </div>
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
          {maintenanceRequests.length === 0 ? (
            <div className="tenant-maintenance-empty">
              <CheckCircle2 size={17} />
              <span>You have no open requests.</span>
            </div>
          ) : (
            <div className="tenant-request-list">
              {maintenanceRequests.map((request) => (
                <div key={request.id}>
                  <span className="tenant-request-icon">
                    <ClipboardList size={16} />
                  </span>
                  <div>
                    <strong>{request.message}</strong>
                    <span>Submitted {request.date}</span>
                  </div>
                  <Badge tone="warning">Submitted</Badge>
                </div>
              ))}
            </div>
          )}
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
                  [
                    [
                      "02 Sep 2026",
                      "September rent & utilities",
                      "Bank transfer",
                      "KSh 1,364.40",
                      "Paid",
                    ],
                    [
                      "01 Aug 2026",
                      "August rent & utilities",
                      "Bank transfer",
                      "KSh 1,348.20",
                      "Paid",
                    ],
                  ],
                )
              }
            >
              <FileText size={15} /> Download statement
            </button>
          </div>
          <div className="tenant-history">
            <div>
              <span className="history-date">02 Sep 2026</span>
              <strong>September rent & utilities</strong>
              <span>Bank transfer</span>
              <b>KSh 1,364.40</b>
              <Badge tone="success">Paid</Badge>
            </div>
            <div>
              <span className="history-date">01 Aug 2026</span>
              <strong>August rent & utilities</strong>
              <span>Bank transfer</span>
              <b>KSh 1,348.20</b>
              <Badge tone="success">Paid</Badge>
            </div>
          </div>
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
            <p className="modal-copy">
              Describe the issue. Your request will be added to this local
              tenant portal.
            </p>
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
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setShowMaintenanceForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="button button-primary">
                <ClipboardList size={15} /> Submit request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function App() {
  const [loggedIn, setLoggedIn] = useState(() =>
    Boolean(localStorage.getItem("harborstone-auth")),
  );
  const [role, setRole] = useState(
    () => localStorage.getItem("harborstone-auth") || "manager",
  );
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("harborstone-theme") === "dark",
  );
  const [page, setPage] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  if (!loggedIn)
    return (
      <Login
        onLogin={(r, remember) => {
          setRole(r);
          setLoggedIn(true);
          if (remember) localStorage.setItem("harborstone-auth", r);
        }}
      />
    );
  if (role === "tenant")
    return (
      <TenantPortal
        onSignOut={() => {
          setLoggedIn(false);
          localStorage.removeItem("harborstone-auth");
        }}
      />
    );
  const pageTitle = navItems.find((n) => n.id === page)?.label || "Dashboard";
  const render =
    page === "dashboard" ? (
      <Dashboard setPage={setPage} onAdd={() => setShowModal(true)} />
    ) : page === "analytics" ? (
      <Analytics />
    ) : page === "properties" ? (
      <Properties onAdd={() => setShowModal(true)} />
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
                  {item.id === "payments" && <em>2</em>}
                </button>
              );
            })}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <Sparkles size={17} />
            <div>
              <strong>September close</strong>
              <small>2 items need attention</small>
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
            onClick={() => {
              setLoggedIn(false);
              localStorage.removeItem("harborstone-auth");
            }}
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
              {role === "tenant" ? "JM" : "AS"}
            </span>
            <div>
              <strong>
                {role === "tenant" ? "Jordan Miller" : "Alex Smith"}
              </strong>
              <small>
                {role === "tenant" ? "Tenant account" : "Property manager"}
              </small>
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
      <main className="main-content">{render}</main>
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="eyebrow">Quick add</div>
                <h2>Add a property</h2>
              </div>
              <button
                className="more-button"
                onClick={() => setShowModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <p className="modal-copy">
              Capture the basics now. You can add tenants, utilities and lease
              details afterwards.
            </p>
            <label>
              Property address
              <input placeholder="e.g. 14 Willow Crescent" />
            </label>
            <div className="form-two">
              <label>
                House / unit
                <input placeholder="House 03" />
              </label>
              <label>
                Monthly rent
                <input placeholder="KSh 1,200" />
              </label>
            </div>
            <div className="modal-actions">
              <button
                className="button button-secondary"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button
                className="button button-primary"
                onClick={() => setShowModal(false)}
              >
                Save property
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const hot = import.meta.hot;
const root = hot?.data.root ?? createRoot(document.getElementById("root"));
root.render(<App />);

if (hot) hot.dispose((data) => (data.root = root));
