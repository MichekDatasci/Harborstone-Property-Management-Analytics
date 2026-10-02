function formatKes(amount) {
  return `KSh ${Number(amount || 0).toLocaleString("en-KE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(date) {
  if (!date) return "—";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function monthKey(date) {
  return date ? date.slice(0, 7) : "";
}

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function throwIfError(result) {
  if (result.error) throw result.error;
  return result.data || [];
}

export async function loadWorkspace(supabase, profile) {
  const results = await Promise.all([
    supabase.from("properties").select("*").order("address"),
    supabase
      .from("tenants")
      .select("*, property:properties(address, house_name, code, monthly_rent, lease_end)")
      .order("full_name"),
    supabase
      .from("payments")
      .select("*, tenant:tenants(full_name), property:properties(address, house_name)")
      .order("rent_month", { ascending: false })
      .order("payment_date", { ascending: false, nullsFirst: false }),
    supabase
      .from("utilities")
      .select("*, tenant:tenants(full_name, email), property:properties(address, house_name)")
      .order("billing_month", { ascending: false }),
    supabase.from("expenses").select("*").order("expense_date", { ascending: false }),
    supabase
      .from("maintenance_requests")
      .select("*, tenant:tenants(full_name), property:properties(address, house_name)")
      .order("created_at", { ascending: false }),
  ]);

  const [
    propertyRows,
    tenantRows,
    paymentRows,
    utilityRows,
    expenseRows,
    maintenanceRows,
  ] = results.map(throwIfError);

  const mappedProperties = propertyRows.map((property) => ({
    ...property,
    houseName: property.house_name,
    unit: property.house_name,
    rent: formatKes(property.monthly_rent),
    lease: formatDate(property.lease_end),
    tenant: tenantRows.find((tenant) => tenant.property_id === property.id)?.full_name || "No tenant assigned",
    status: tenantRows.some((tenant) => tenant.property_id === property.id) ? "Occupied" : "Vacant",
  }));
  const currentMonth = new Date().toISOString().slice(0, 7);
  const mappedTenants = tenantRows.map((tenant) => ({
    ...tenant,
    id: tenant.id,
    name: tenant.full_name,
    initials: initials(tenant.full_name),
    contact: tenant.email,
    phone: tenant.phone,
    property_id: tenant.property_id,
    monthlyRent: Number(tenant.property?.monthly_rent || 0),
    property: tenant.property
      ? `${tenant.property.address} · ${tenant.property.house_name}`
      : "Property unavailable",
    since: formatDate(tenant.lease_start),
    status: (() => {
      const currentPayment = paymentRows.find(
        (payment) =>
          payment.tenant_id === tenant.id &&
          monthKey(payment.rent_month) === currentMonth,
      );
      if (!currentPayment) return "No payment record";
      if (currentPayment.status === "paid") return "Up to date";
      if (currentPayment.status === "partial") return "Partial payment";
      return currentPayment.status[0].toUpperCase() + currentPayment.status.slice(1);
    })(),
  }));
  const mappedPayments = paymentRows.map((payment) => ({
    ...payment,
    calendarDate: payment.payment_date || payment.rent_month,
    tenant: payment.tenant?.full_name || "Tenant",
    property: payment.property?.address || "Property",
    date: formatDate(payment.payment_date),
    amount: formatKes(payment.amount),
    amountCents: Math.round(Number(payment.amount) * 100),
    monthKey: monthKey(payment.rent_month),
    status: payment.status[0].toUpperCase() + payment.status.slice(1),
    method: payment.method,
  }));
  const mappedUtilities = utilityRows.map((utility) => ({
    ...utility,
    waterValue: Number(utility.water),
    electricityValue: Number(utility.electricity),
    wasteValue: Number(utility.waste),
    house: utility.property
      ? `${utility.property.address} · ${utility.property.house_name}`
      : "Property",
    tenant: utility.tenant?.full_name || "Tenant",
    tenantEmail: utility.tenant?.email || "",
    water: formatKes(utility.water),
    electricity: formatKes(utility.electricity),
    waste: formatKes(utility.waste),
    monthKey: monthKey(utility.billing_month),
    status: utility.status[0].toUpperCase() + utility.status.slice(1),
  }));
  const mappedExpenses = expenseRows.map((expense) => ({
    ...expense,
    id: expense.id,
    title: expense.title,
    amountValue: Number(expense.amount),
    detail: `${formatDate(expense.expense_date)} · ${expense.category}`,
    amount: formatKes(expense.amount),
  }));
  const mappedMaintenance = maintenanceRows.map((request) => ({
    ...request,
    date: formatDate(request.created_at.slice(0, 10)),
    tenantName: request.tenant?.full_name || "Tenant",
    propertyName: request.property
      ? `${request.property.address} · ${request.property.house_name}`
      : "Property",
  }));

  return {
    profile,
    properties: mappedProperties,
    tenants: mappedTenants,
    payments: mappedPayments,
    utilities: mappedUtilities,
    expenses: mappedExpenses,
    maintenanceRequests: mappedMaintenance,
  };
}

export function currencyToNumber(value) {
  const amount = Number(String(value).replace(/[^\d.-]/g, ""));
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Enter a valid, non-negative amount.");
  }
  return amount;
}
