function formatKes(amount) {
  const numericAmount = Number(amount ?? 0);

  return `KSh ${numericAmount.toLocaleString("en-KE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(date) {
  if (!date) return "—";

  const parsedDate = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function monthKey(date) {
  return typeof date === "string" ? date.slice(0, 7) : "";
}

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function capitalizeStatus(value) {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

async function loadAllRows(queryPage) {
  const pageSize = 1000;
  const rows = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await queryPage(from, from + pageSize - 1);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < pageSize) return rows;
  }
}

async function loadMaintenanceRequests(supabase, configureQuery) {
  const requests = await loadAllRows((from, to) =>
    configureQuery(
      supabase
        .from("maintenance_requests")
        .select("*, tenant:tenants(full_name), property:properties(address, house_name)"),
    )
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );

  if (!requests.length) return requests;

  const updates = await loadAllRows((from, to) =>
    supabase
      .from("maintenance_request_updates")
      .select("*")
      .in(
        "request_id",
        requests.map((request) => request.id),
      )
      .order("created_at")
      .order("id")
      .range(from, to),
  );
  const updatesByRequest = new Map();
  for (const update of updates) {
    const requestUpdates = updatesByRequest.get(update.request_id) || [];
    requestUpdates.push(update);
    updatesByRequest.set(update.request_id, requestUpdates);
  }

  return requests.map((request) => ({
    ...request,
    updates: updatesByRequest.get(request.id) || [],
  }));
}

function propertyLabel(property) {
  if (!property) return "Property";
  return `${property.address} · ${property.house_name}`;
}

export function sameId(left, right) {
  return left != null && right != null && String(left) === String(right);
}

function getTenantStatus(tenant, paymentRows, currentMonth) {
  const currentPayment = paymentRows.find(
    (payment) =>
      sameId(payment.tenant_id, tenant.id) &&
      monthKey(payment.rent_month) === currentMonth,
  );

  if (!currentPayment) return "No payment record";
  if (currentPayment.status === "paid") return "Up to date";
  if (currentPayment.status === "partial") return "Partial payment";

  return capitalizeStatus(currentPayment.status);
}

export function mapPropertyRow(property, tenantRows = []) {
  const tenants = tenantRows.filter((tenant) =>
    sameId(tenant.property_id, property.id),
  );

  return {
    ...property,
    houseName: property.house_name,
    unit: property.house_name,
    rent: formatKes(property.monthly_rent),
    lease: formatDate(property.lease_end),
    tenant: tenants[0]?.full_name || "No tenant assigned",
    status: tenants.length ? "Occupied" : "Vacant",
  };
}

export async function loadWorkspace(supabase, profile, userId) {
  let results;
  if (profile.role === "tenant") {
    if (!userId) throw new Error("A signed-in tenant account is required.");
    const { data, error } = await supabase
      .from("tenants")
      .select("*, property:properties(address, house_name, code, monthly_rent, lease_end)")
      .eq("auth_user_id", userId)
      .limit(2);
    if (error) throw error;
    if (data.length > 1) {
      throw new Error(
        "This login is linked to multiple tenant records. Ask your manager to correct the account link.",
      );
    }
    const tenantRows = data;
    const tenantId = tenantRows[0]?.id;
    const propertyIds = tenantRows.map((tenant) => tenant.property_id);
    const loadTenantRows = (table, selection, configure) =>
      tenantId
        ? loadAllRows((from, to) =>
            configure(supabase.from(table).select(selection))
              .order("id")
              .range(from, to),
          )
        : Promise.resolve([]);

    const [propertyRows, paymentRows, utilityRows, maintenanceRows] =
      await Promise.all([
        propertyIds.length
          ? loadAllRows((from, to) =>
              supabase
                .from("properties")
                .select("*")
                .in("id", propertyIds)
                .order("address")
                .order("id")
                .range(from, to),
            )
          : Promise.resolve([]),
        loadTenantRows(
          "payments",
          "*, tenant:tenants(full_name), property:properties(address, house_name)",
          (query) => query.eq("tenant_id", tenantId),
        ),
        loadTenantRows(
          "utilities",
          "*, tenant:tenants(full_name, email), property:properties(address, house_name)",
          (query) => query.eq("tenant_id", tenantId),
        ),
        loadMaintenanceRequests(supabase, (query) =>
          query.eq("tenant_id", tenantId),
        ),
      ]);
    results = [
      propertyRows,
      tenantRows,
      paymentRows,
      utilityRows,
      [],
      maintenanceRows,
    ];
  } else {
    results = await Promise.all([
      loadAllRows((from, to) =>
        supabase
          .from("properties")
          .select("*")
          .order("address")
          .order("id")
          .range(from, to),
      ),
      loadAllRows((from, to) =>
        supabase
          .from("tenants")
          .select("*, property:properties(address, house_name, code, monthly_rent, lease_end)")
          .order("full_name")
          .order("id")
          .range(from, to),
      ),
      loadAllRows((from, to) =>
        supabase
          .from("payments")
          .select("*, tenant:tenants(full_name), property:properties(address, house_name)")
          .order("rent_month", { ascending: false })
          .order("payment_date", { ascending: false, nullsFirst: false })
          .order("id")
          .range(from, to),
      ),
      loadAllRows((from, to) =>
        supabase
          .from("utilities")
          .select("*, tenant:tenants(full_name, email), property:properties(address, house_name)")
          .order("billing_month", { ascending: false })
          .order("id")
          .range(from, to),
      ),
      loadAllRows((from, to) =>
        supabase
          .from("expenses")
          .select("*")
          .order("expense_date", { ascending: false })
          .order("id")
          .range(from, to),
      ),
      loadMaintenanceRequests(supabase, (query) => query),
    ]);
  }

  const [
    propertyRows,
    tenantRows,
    paymentRows,
    utilityRows,
    expenseRows,
    maintenanceRows,
  ] = results;

  const currentMonth = new Date().toISOString().slice(0, 7);

  const mappedProperties = propertyRows.map((property) =>
    mapPropertyRow(property, tenantRows),
  );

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
      ? propertyLabel(tenant.property)
      : "Awaiting house assignment",
    since: formatDate(tenant.lease_start),
    status: getTenantStatus(tenant, paymentRows, currentMonth),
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
    status: capitalizeStatus(payment.status),
    method: payment.method,
  }));

  const mappedUtilities = utilityRows.map((utility) => ({
    ...utility,
    waterValue: Number(utility.water),
    electricityValue: Number(utility.electricity),
    wasteValue: Number(utility.waste),
    house: utility.property ? propertyLabel(utility.property) : "Property",
    tenant: utility.tenant?.full_name || "Tenant",
    tenantEmail: utility.tenant?.email || "",
    water: formatKes(utility.water),
    electricity: formatKes(utility.electricity),
    waste: formatKes(utility.waste),
    monthKey: monthKey(utility.billing_month),
    status: capitalizeStatus(utility.status),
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
    date: formatDate(request.created_at?.slice(0, 10)),
    tenantName: request.tenant?.full_name || "Tenant",
    propertyName: request.property ? propertyLabel(request.property) : "Property",
    updates: (request.updates || []).sort(
      (left, right) => new Date(left.created_at) - new Date(right.created_at),
    ),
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