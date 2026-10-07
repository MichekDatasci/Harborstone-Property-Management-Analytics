import "dotenv/config";
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { Resend } from "resend";
import { normalizeKenyanPhone, kes, escapeHtml, settledStatus } from "./utils.js";

const PORT = Number(process.env.PORT || process.env.API_PORT || 8787);
const HOST = process.env.API_HOST || "0.0.0.0";
const APP_URL =
  process.env.APP_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  `http://localhost:5173`;
const DIST_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../dist",
);
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;
const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;
const emailFrom =
  process.env.EMAIL_FROM || "Harborstone <onboarding@resend.dev>";
const schedulerEnabled = process.env.ENABLE_NOTIFICATION_SCHEDULER === "true";
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin =
  supabaseUrl && supabaseAnonKey && supabaseServiceRoleKey
    ? createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;
const allowedOrigins = new Set(
  [process.env.APP_URL, ...(process.env.CORS_ORIGINS || "").split(",")]
    .filter(Boolean)
    .map((origin) => origin.replace(/\/$/, "")),
);
let tenantNotificationRecipients = [];
try {
  tenantNotificationRecipients = JSON.parse(
    process.env.TENANT_NOTIFICATIONS_JSON || "[]",
  );
} catch {
  console.warn(
    "[notifications] TENANT_NOTIFICATIONS_JSON is invalid; scheduler will remain idle.",
  );
}

const mpesa = {
  key: process.env.MPESA_CONSUMER_KEY,
  secret: process.env.MPESA_CONSUMER_SECRET,
  shortcode: process.env.MPESA_SHORTCODE,
  passkey: process.env.MPESA_PASSKEY,
  callbackSecret: process.env.MPESA_CALLBACK_SECRET,
  callbackBase: (process.env.MPESA_CALLBACK_URL || process.env.APP_URL || "").replace(/\/$/, ""),
  type: process.env.MPESA_TRANSACTION_TYPE || "CustomerPayBillOnline",
  baseUrl:
    process.env.MPESA_ENV === "production"
      ? "https://api.safaricom.co.ke"
      : "https://sandbox.safaricom.co.ke",
};
const mpesaConfigured = Boolean(
  mpesa.key && mpesa.secret && mpesa.shortcode && mpesa.passkey && mpesa.callbackSecret && mpesa.callbackBase,
);
async function mpesaToken() {
  const response = await fetch(
    `${mpesa.baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${Buffer.from(`${mpesa.key}:${mpesa.secret}`).toString("base64")}` } },
  );
  if (!response.ok) throw new Error("Could not authenticate with M-Pesa.");
  return (await response.json()).access_token;
}
async function sendStkPush({ phone, amount, reference }) {
  const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const password = Buffer.from(`${mpesa.shortcode}${mpesa.passkey}${timestamp}`).toString("base64");
  const response = await fetch(`${mpesa.baseUrl}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${await mpesaToken()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: mpesa.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: mpesa.type,
      Amount: Math.ceil(amount),
      PartyA: phone,
      PartyB: mpesa.shortcode,
      PhoneNumber: phone,
      CallBackURL: `${mpesa.callbackBase}/api/mpesa/callback/${mpesa.callbackSecret}`,
      AccountReference: reference.slice(0, 12),
      TransactionDesc: "Rent payment",
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.ResponseCode !== "0") {
    throw new Error(result.errorMessage || result.ResponseDescription || "M-Pesa rejected the payment request.");
  }
  return result.CheckoutRequestID;
}
// The paying tenant is always derived from the signed-in account, never trusted
// from the request. If the manager added the record by email before the tenant
// signed up, link it now (only for a confirmed email address).
async function findPayingTenant(user) {
  const columns = "id, manager_id, property_id, email";
  const { data: linked, error } = await supabaseAdmin
    .from("tenants")
    .select(columns)
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (linked) return linked;
  if (!user.email || !user.email_confirmed_at) return null;
  const { data: byEmail, error: emailError } = await supabaseAdmin
    .from("tenants")
    .select(columns)
    .ilike("email", user.email)
    .is("auth_user_id", null)
    .limit(2);
  if (emailError) throw emailError;
  if (byEmail?.length !== 1) return null;
  const { error: linkError } = await supabaseAdmin
    .from("tenants")
    .update({ auth_user_id: user.id })
    .eq("id", byEmail[0].id)
    .is("auth_user_id", null);
  if (linkError) throw linkError;
  return byEmail[0];
}
const NOT_LINKED_MESSAGE =
  "Your account is not linked to a rental record yet. Ask your property manager to add you using your sign-in email, then try again.";
async function getSignedInUser(req) {
  const token = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice(7)
    : "";
  if (!token) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  return error ? null : data.user;
}

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=15552000; includeSubDomains",
};
// Small in-memory limiter: enough to blunt abuse on a single instance.
const rateBuckets = new Map();
function rateLimited(req, bucket, limit, windowMs) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "")
    .split(",")[0]
    .trim();
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateBuckets) if (entry.resetAt <= now) rateBuckets.delete(key);
}, 60 * 1000).unref();

function json(req, res, status, payload) {
  const origin = req.headers.origin?.replace(/\/$/, "");
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    "Content-Type": "application/json",
    ...(origin && allowedOrigins.has(origin)
      ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" }
      : {}),
    "Access-Control-Allow-Headers": "Content-Type, Stripe-Signature, Authorization",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  });
  res.end(JSON.stringify(payload));
}
function apiError(req, res, status, message) {
  return json(req, res, status, { error: message });
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) req.destroy();
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}
function emailSubject(type, property) {
  return type === "utilities_updated"
    ? `Utility charges updated for ${property}`
    : `Rent reminder for ${property}`;
}
function emailHtml({
  type,
  tenantName = "Tenant",
  property = "your rental home",
  dueDate = "the due date",
  amount = "",
  message = "",
}) {
  const heading =
    type === "utilities_updated"
      ? "Your utility charges have been updated"
      : "Your rent payment is due soon";
  return `<div style="font-family:Arial,sans-serif;color:#26323b;max-width:620px"><h2>${heading}</h2><p>Hello ${tenantName},</p><p>${message || (type === "utilities_updated" ? `Updated water, electricity and waste charges are now available for ${property}.` : `This is a reminder that rent for ${property} is due on ${dueDate}.`)}</p>${amount ? `<p><strong>Amount:</strong> ${amount}</p>` : ""}<p>Sign in to your Harborstone tenant portal to review the details.</p><p style="color:#728089;font-size:12px">Harborstone Property Management</p></div>`;
}
async function sendNotification(payload) {
  if (!resend)
    return {
      demo: true,
      delivered: false,
      message:
        "Resend is not configured. Set RESEND_API_KEY and EMAIL_FROM to send real email.",
    };
  if (!payload.to) throw new Error("Recipient email is required.");
  const result = await resend.emails.send({
    from: emailFrom,
    to: [payload.to],
    subject: emailSubject(payload.type, payload.property),
    html: emailHtml(payload),
  });
  return { demo: false, delivered: true, id: result.data?.id || null };
}

// Emails a receipt to the tenant and a copy to the manager. Never throws:
// a mail problem must not undo a payment that was already recorded.
async function sendReceiptEmails(paymentId) {
  if (!resend || !supabaseAdmin) return;
  try {
    const { data: payment, error } = await supabaseAdmin
      .from("payments")
      .select("*, tenant:tenants(full_name, email), property:properties(address, house_name)")
      .eq("id", paymentId)
      .maybeSingle();
    if (error || !payment || !["paid", "partial"].includes(payment.status)) return;
    const { data: managerData } = await supabaseAdmin.auth.admin.getUserById(payment.manager_id);
    const rows = [
      ["Receipt no.", payment.transaction_reference || payment.id.slice(0, 8).toUpperCase()],
      ["Tenant", payment.tenant?.full_name],
      ["Property", [payment.property?.address, payment.property?.house_name].filter(Boolean).join(" · ")],
      ["Rent month", String(payment.rent_month).slice(0, 7)],
      ["Method", payment.method],
      ["Status", payment.status === "paid" ? "Paid in full" : "Partial payment"],
      ["Date", payment.payment_date],
      ["Amount", kes(payment.amount)],
    ];
    const table = rows
      .map(([label, value]) => `<tr><td style="padding:6px 12px 6px 0;color:#728089">${label}</td><td style="padding:6px 0"><strong>${escapeHtml(value)}</strong></td></tr>`)
      .join("");
    const html = (greeting) =>
      `<div style="font-family:Arial,sans-serif;color:#26323b;max-width:560px"><h2>Payment receipt</h2><p>${greeting}</p><table>${table}</table><p style="color:#728089;font-size:12px">Harborstone Property Management</p></div>`;
    const subject = `Payment receipt · ${kes(payment.amount)}`;
    const sends = [];
    if (payment.tenant?.email) {
      sends.push(resend.emails.send({ from: emailFrom, to: [payment.tenant.email], subject, html: html(`Hello ${escapeHtml(payment.tenant.full_name)}, we have received your payment. Thank you.`) }));
    }
    const managerEmail = managerData?.user?.email;
    if (managerEmail) {
      sends.push(resend.emails.send({ from: emailFrom, to: [managerEmail], subject: `${subject} from ${payment.tenant?.full_name || "tenant"}`, html: html("A tenant payment was recorded automatically.") }));
    }
    await Promise.allSettled(sends);
  } catch (error) {
    console.error("[receipt] could not send:", error.message);
  }
}

// STK push status query, used to settle payments whose callback never arrived.
async function queryStkStatus(checkoutRequestId) {
  const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const password = Buffer.from(`${mpesa.shortcode}${mpesa.passkey}${timestamp}`).toString("base64");
  const response = await fetch(`${mpesa.baseUrl}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await mpesaToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: mpesa.shortcode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
  });
  return response.json().catch(() => ({}));
}

// Settles pending payments that never got their callback/webhook.
let reconciling = false;
async function reconcilePendingPayments() {
  if (!supabaseAdmin || reconciling) return;
  reconciling = true;
  try {
    const cutoff = new Date(Date.now() - 3 * 60 * 1000).toISOString();
    const { data: pending, error } = await supabaseAdmin
      .from("payments")
      .select("id, amount, checkout_request_id, stripe_session_id")
      .eq("status", "pending")
      .lt("created_at", cutoff)
      .or("checkout_request_id.not.is.null,stripe_session_id.not.is.null")
      .limit(50);
    if (error) throw error;
    for (const payment of pending || []) {
      try {
        let patch = null;
        if (payment.checkout_request_id && mpesaConfigured) {
          const result = await queryStkStatus(payment.checkout_request_id);
          if (result.ResultCode === undefined) continue; // still processing
          patch =
            String(result.ResultCode) === "0"
              ? { status: "paid", payment_date: new Date().toISOString().slice(0, 10), description: "M-Pesa payment confirmed by status check" }
              : { status: "failed", failure_reason: String(result.ResultDesc || "Payment not completed").slice(0, 200) };
        } else if (payment.stripe_session_id && stripe) {
          const session = await stripe.checkout.sessions.retrieve(payment.stripe_session_id);
          if (session.payment_status === "paid") {
            patch = {
              status: settledStatus(session.amount_total / 100, payment.amount),
              amount: session.amount_total / 100,
              payment_date: new Date().toISOString().slice(0, 10),
              transaction_reference: String(session.payment_intent || session.id).toUpperCase(),
              description: "Card payment confirmed by Stripe status check",
            };
          } else if (session.status === "expired") {
            patch = { status: "failed", failure_reason: "Checkout expired" };
          }
        }
        if (!patch) continue;
        const { data: updated } = await supabaseAdmin
          .from("payments")
          .update(patch)
          .eq("id", payment.id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();
        if (updated && patch.status !== "failed") void sendReceiptEmails(payment.id);
      } catch (itemError) {
        console.error(`[reconcile] payment ${payment.id}:`, itemError.message);
      }
    }
  } catch (error) {
    console.error("[reconcile] failed:", error.message);
  } finally {
    reconciling = false;
  }
}

async function requireManager(req) {
  if (!supabaseAdmin) {
    const error = new Error(
      "Supabase server configuration is missing. Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.",
    );
    error.status = 503;
    throw error;
  }
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) {
    const error = new Error("Sign in as the property manager to continue.");
    error.status = 401;
    throw error;
  }
  const { data: authData, error: authError } =
    await supabaseAdmin.auth.getUser(token);
  if (authError || !authData.user) {
    const error = new Error("Your session is invalid or expired. Sign in again.");
    error.status = 401;
    throw error;
  }
  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (profile?.role !== "manager") {
    const error = new Error("Only a property manager can do this.");
    error.status = 403;
    throw error;
  }
  return authData.user;
}

async function handle(req, res) {
  if (req.method === "OPTIONS") return json(req, res, 204, {});
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (url.pathname.startsWith("/api/") && !url.pathname.startsWith("/api/mpesa/callback/") && url.pathname !== "/api/stripe-webhook") {
    const paymentStart = url.pathname.startsWith("/api/tenant-payments");
    if (
      rateLimited(req, "api", 120, 60 * 1000) ||
      (paymentStart && rateLimited(req, "pay", 10, 60 * 1000))
    ) {
      return apiError(req, res, 429, "Too many requests. Please wait a minute and try again.");
    }
  }
  if (req.method === "GET" && url.pathname === "/api/health")
    return json(req, res, 200, {
      ok: true,
      stripeConfigured: Boolean(stripe),
      resendConfigured: Boolean(resend),
      schedulerEnabled,
      supabaseConfigured: Boolean(supabaseAdmin),
      mpesaConfigured,
    });
  if (req.method === "POST" && url.pathname === "/api/tenant-payments/stripe") {
    try {
      if (!supabaseAdmin) {
        return apiError(req, res, 503, "Supabase server configuration is missing.");
      }
      if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
        return apiError(req, res, 503, "Card payments are not configured. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.");
      }
      const user = await getSignedInUser(req);
      if (!user) return apiError(req, res, 401, "Your session is invalid or expired. Sign in again.");
      let body;
      try {
        body = JSON.parse((await readBody(req)) || "{}");
      } catch {
        return apiError(req, res, 400, "Request body must be valid JSON.");
      }
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount < 1 || amount > 1000000) {
        return apiError(req, res, 400, "Enter a payment amount between KSh 1 and 1,000,000.");
      }
      const rentMonth = typeof body.rentMonth === "string" ? body.rentMonth : "";
      if (!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(rentMonth)) {
        return apiError(req, res, 400, "A valid rent month is required.");
      }
      const tenant = await findPayingTenant(user);
      if (!tenant) return apiError(req, res, 403, NOT_LINKED_MESSAGE);
      if (!tenant.property_id) {
        return apiError(req, res, 403, "You have not been assigned a house yet. Ask your property manager to assign you before paying.");
      }

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [
          {
            price_data: {
              currency: "kes",
              product_data: { name: "Residential rent payment" },
              unit_amount: Math.round(amount * 100),
            },
            quantity: 1,
          },
        ],
        success_url: `${APP_URL}/?payment=success`,
        cancel_url: `${APP_URL}/?payment=cancelled`,
        customer_email: tenant.email || user.email || undefined,
        metadata: { tenantId: tenant.id, propertyId: tenant.property_id || "" },
      });
      const { error: insertError } = await supabaseAdmin.from("payments").insert({
        manager_id: tenant.manager_id,
        tenant_id: tenant.id,
        property_id: tenant.property_id,
        rent_month: rentMonth,
        payment_date: null,
        amount: Math.round(amount * 100) / 100,
        method: "Stripe Checkout",
        status: "pending",
        description: "Card payment started; awaiting Stripe confirmation",
        stripe_session_id: session.id,
      });
      if (insertError) throw insertError;
      return json(req, res, 201, { checkoutUrl: session.url });
    } catch (error) {
      return apiError(req, res, 500, `Could not start the card payment: ${error.message}`);
    }
  }
  if (req.method === "POST" && url.pathname === "/api/tenant-payments/stk") {
    try {
      if (!supabaseAdmin) {
        return apiError(req, res, 503, "Supabase server configuration is missing.");
      }
      if (!mpesaConfigured) {
        return apiError(req, res, 503, "M-Pesa is not configured on the server. Use the receipt code option instead.");
      }
      const user = await getSignedInUser(req);
      if (!user) return apiError(req, res, 401, "Your session is invalid or expired. Sign in again.");
      let body;
      try {
        body = JSON.parse((await readBody(req)) || "{}");
      } catch {
        return apiError(req, res, 400, "Request body must be valid JSON.");
      }
      const phone = normalizeKenyanPhone(body.phone);
      if (!phone) return apiError(req, res, 400, "Enter a valid Safaricom number, e.g. 0712345678.");
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount < 1 || amount > 250000) {
        return apiError(req, res, 400, "Enter a payment amount between KSh 1 and 250,000.");
      }
      const rentMonth = typeof body.rentMonth === "string" ? body.rentMonth : "";
      if (!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(rentMonth)) {
        return apiError(req, res, 400, "A valid rent month is required.");
      }
      const tenant = await findPayingTenant(user);
      if (!tenant) return apiError(req, res, 403, NOT_LINKED_MESSAGE);

      if (!tenant.property_id) {
        return apiError(req, res, 403, "You have not been assigned a house yet. Ask your property manager to assign you before paying.");
      }
      // Record the pending payment first so the M-Pesa callback can never
      // arrive before the row exists.
      const { data: pending, error: insertError } = await supabaseAdmin
        .from("payments")
        .insert({
          manager_id: tenant.manager_id,
          tenant_id: tenant.id,
          property_id: tenant.property_id,
          rent_month: rentMonth,
          payment_date: null,
          amount: Math.round(amount * 100) / 100,
          method: "M-Pesa",
          status: "pending",
          description: "M-Pesa STK push; awaiting customer PIN",
        })
        .select("id")
        .single();
      if (insertError) throw insertError;
      let checkoutRequestId;
      try {
        checkoutRequestId = await sendStkPush({
          phone,
          amount,
          reference: tenant.id.replace(/-/g, ""),
        });
      } catch (stkError) {
        await supabaseAdmin.from("payments").delete().eq("id", pending.id);
        throw stkError;
      }
      const { error: linkError } = await supabaseAdmin
        .from("payments")
        .update({ checkout_request_id: checkoutRequestId })
        .eq("id", pending.id);
      if (linkError) throw linkError;
      return json(req, res, 201, {
        checkoutRequestId,
        message: "Check your phone and enter your M-Pesa PIN.",
      });
    } catch (error) {
      return apiError(req, res, 500, `Could not start the M-Pesa payment: ${error.message}`);
    }
  }
  if (req.method === "POST" && url.pathname.startsWith("/api/mpesa/callback/")) {
    // Safaricom expects a 200 acknowledgement whatever happens.
    const ack = () => json(req, res, 200, { ResultCode: 0, ResultDesc: "Accepted" });
    const supplied = Buffer.from(url.pathname.slice("/api/mpesa/callback/".length));
    const expected = Buffer.from(mpesa.callbackSecret || "");
    if (!supabaseAdmin || !expected.length || supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
      return apiError(req, res, 403, "Forbidden");
    }
    try {
      const { Body } = JSON.parse((await readBody(req)) || "{}");
      const callback = Body?.stkCallback;
      if (!callback?.CheckoutRequestID) return ack();
      const { data: payment, error: findError } = await supabaseAdmin
        .from("payments")
        .select("id, amount, status")
        .eq("checkout_request_id", callback.CheckoutRequestID)
        .maybeSingle();
      if (findError) throw findError;
      if (!payment || payment.status !== "pending") return ack();

      if (callback.ResultCode === 0) {
        const items = Object.fromEntries(
          (callback.CallbackMetadata?.Item || []).map((item) => [item.Name, item.Value]),
        );
        const paid = Number(items.Amount);
        const { error: updateError } = await supabaseAdmin
          .from("payments")
          .update({
            status: settledStatus(paid, payment.amount),
            amount: Number.isFinite(paid) && paid > 0 ? paid : payment.amount,
            payment_date: new Date().toISOString().slice(0, 10),
            transaction_reference: items.MpesaReceiptNumber || null,
            description: "M-Pesa payment confirmed automatically",
          })
          .eq("id", payment.id);
        if (updateError) throw updateError;
        void sendReceiptEmails(payment.id);
      } else {
        await supabaseAdmin
          .from("payments")
          .update({ status: "failed", failure_reason: String(callback.ResultDesc || "").slice(0, 200) })
          .eq("id", payment.id);
      }
    } catch (error) {
      console.error("[mpesa] callback failed:", error.message);
    }
    return ack();
  }
  if (req.method === "POST" && url.pathname === "/api/tenant-payments") {
    try {
      if (!supabaseAdmin) {
        return apiError(
          req,
          res,
          503,
          "Supabase server configuration is missing. Configure SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.",
        );
      }
      const token = req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.slice(7)
        : "";
      if (!token) {
        return apiError(req, res, 401, "Sign in to submit a payment receipt.");
      }
      const { data: authData, error: authError } =
        await supabaseAdmin.auth.getUser(token);
      if (authError || !authData.user) {
        return apiError(req, res, 401, "Your session is invalid or expired. Sign in again.");
      }

      let body;
      try {
        body = JSON.parse((await readBody(req)) || "{}");
      } catch {
        return apiError(req, res, 400, "Request body must be valid JSON.");
      }
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return apiError(req, res, 400, "Request body must be a JSON object.");
      }
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount < 0.01 || amount > 9999999999.99) {
        return apiError(req, res, 400, "Enter a valid payment amount.");
      }
      const rentMonth =
        typeof body.rentMonth === "string" ? body.rentMonth : "";
      if (!/^\d{4}-(0[1-9]|1[0-2])-01$/.test(rentMonth)) {
        return apiError(req, res, 400, "A valid rent month is required.");
      }
      const transactionReference =
        typeof body.transactionReference === "string"
          ? body.transactionReference.trim().toUpperCase()
          : "";
      if (!/^[A-Z0-9]{6,20}$/.test(transactionReference)) {
        return apiError(req, res, 400, "Enter the 6–20 character M-Pesa receipt code.");
      }

      const tenant = await findPayingTenant(authData.user);
      if (!tenant) return apiError(req, res, 403, NOT_LINKED_MESSAGE);

      const { error: insertError } = await supabaseAdmin.from("payments").insert({
        manager_id: tenant.manager_id,
        tenant_id: tenant.id,
        property_id: tenant.property_id,
        rent_month: rentMonth,
        payment_date: null,
        amount: Math.round(amount * 100) / 100,
        method: "Pochi la Biashara",
        status: "pending",
        description: "Tenant-submitted Pochi payment; awaiting manager verification",
        transaction_reference: transactionReference,
      });
      if (insertError?.code === "23505") {
        return apiError(req, res, 409, "This M-Pesa receipt code has already been submitted.");
      }
      if (insertError) throw insertError;
      return json(req, res, 201, {
        submitted: true,
        message: "Payment receipt submitted for manager verification.",
      });
    } catch (error) {
      return apiError(
        req,
        res,
        500,
        `Could not submit the payment receipt: ${error.message}`,
      );
    }
  }
  if (req.method === "POST" && url.pathname === "/api/tenants/invite") {
    try {
      const manager = await requireManager(req);
      const body = JSON.parse((await readBody(req)) || "{}");
      if (typeof body.tenantId !== "string" || !body.tenantId) {
        return apiError(req, res, 400, "A tenant record is required.");
      }
      const { data: tenant, error: tenantError } = await supabaseAdmin
        .from("tenants")
        .select("id, full_name, email, auth_user_id, manager_id")
        .eq("id", body.tenantId)
        .eq("manager_id", manager.id)
        .maybeSingle();
      if (tenantError) throw tenantError;
      if (!tenant) return apiError(req, res, 404, "Tenant record not found.");
      if (tenant.auth_user_id) {
        return json(req, res, 200, {
          invited: false,
          linked: true,
          message: "The existing tenant account is linked to this rental record.",
        });
      }
      const { data: invitation, error: inviteError } =
        await supabaseAdmin.auth.admin.inviteUserByEmail(tenant.email, {
          data: { full_name: tenant.full_name, must_set_password: true },
          redirectTo: APP_URL,
        });
      if (inviteError) {
        const status = /already|registered|exists/i.test(inviteError.message)
          ? 409
          : 400;
        return apiError(req, res, status, inviteError.message);
      }
      const { error: linkError } = await supabaseAdmin
        .from("tenants")
        .update({ auth_user_id: invitation.user.id })
        .eq("id", tenant.id)
        .eq("manager_id", manager.id);
      if (linkError) {
        return apiError(
          req,
          res,
          500,
          `The invitation was sent but could not be linked to the tenant record. Contact support before sending another invite. ${linkError.message}`,
        );
      }
      return json(req, res, 200, {
        invited: true,
        message: `A sign-in invitation was sent to ${tenant.email}.`,
      });
    } catch (error) {
      return apiError(
        req,
        res,
        error.status || 500,
        error.status ? error.message : `Tenant invitation failed: ${error.message}`,
      );
    }
  }
  if (req.method === "POST" && url.pathname === "/api/send-notification") {
    try {
      await requireManager(req);
      const result = await sendNotification(
        JSON.parse((await readBody(req)) || "{}"),
      );
      return json(req, res, 200, result);
    } catch (error) {
      return apiError(req, res, error.status || 400, error.message);
    }
  }
  if (req.method === "POST" && url.pathname === "/api/payments/receipt") {
    try {
      const manager = await requireManager(req);
      const body = JSON.parse((await readBody(req)) || "{}");
      if (typeof body.paymentId !== "string" || !body.paymentId) {
        return apiError(req, res, 400, "A payment is required.");
      }
      const { data: payment, error } = await supabaseAdmin
        .from("payments")
        .select("id, manager_id")
        .eq("id", body.paymentId)
        .maybeSingle();
      if (error) throw error;
      if (!payment || payment.manager_id !== manager.id) {
        return apiError(req, res, 404, "Payment not found.");
      }
      await sendReceiptEmails(payment.id);
      return json(req, res, 200, { sent: Boolean(resend) });
    } catch (error) {
      return apiError(req, res, error.status || 400, error.message);
    }
  }
  if (req.method === "POST" && url.pathname === "/api/stripe-webhook") {
    const raw = await readBody(req);
    let event;
    try {
      event =
        process.env.STRIPE_WEBHOOK_SECRET && stripe
          ? stripe.webhooks.constructEvent(
              raw,
              req.headers["stripe-signature"],
              process.env.STRIPE_WEBHOOK_SECRET,
            )
          : JSON.parse(raw); // unsigned events are only logged, never recorded
    } catch (error) {
      return apiError(req, res, 400, `Webhook verification failed: ${error.message}`);
    }
    if (event.type === "checkout.session.completed")
      console.log(`[payment] Checkout completed: ${event.data.object.id}`);
    if (
      supabaseAdmin &&
      stripe &&
      process.env.STRIPE_WEBHOOK_SECRET &&
      ["checkout.session.completed", "checkout.session.expired"].includes(event.type)
    ) {
      try {
        const session = event.data.object;
        const { data: existing, error: findError } = await supabaseAdmin
          .from("payments")
          .select("id, amount, status")
          .eq("stripe_session_id", session.id)
          .maybeSingle();
        if (findError) throw findError;
        let payment = existing;
        if (!payment && event.type === "checkout.session.completed" && session.payment_status === "paid" && session.metadata?.tenantId) {
          // The webhook beat the row that records the checkout; create it now.
          const { data: tenantRow } = await supabaseAdmin
            .from("tenants")
            .select("id, manager_id, property_id")
            .eq("id", session.metadata.tenantId)
            .maybeSingle();
          if (tenantRow?.property_id) {
            const { data: created, error: createError } = await supabaseAdmin
              .from("payments")
              .insert({
                manager_id: tenantRow.manager_id,
                tenant_id: tenantRow.id,
                property_id: tenantRow.property_id,
                rent_month: `${new Date().toISOString().slice(0, 7)}-01`,
                amount: session.amount_total / 100,
                method: "Stripe Checkout",
                status: "pending",
                stripe_session_id: session.id,
              })
              .select("id, amount, status")
              .single();
            if (createError && createError.code !== "23505") throw createError;
            payment = created || null;
          }
        }
        if (payment?.status === "pending") {
          const paidNow =
            event.type === "checkout.session.completed" &&
            session.payment_status === "paid";
          const { error: updateError } = await supabaseAdmin
            .from("payments")
            .update(
              paidNow
                ? {
                    status: settledStatus(session.amount_total / 100, payment.amount),
                    amount: session.amount_total / 100,
                    payment_date: new Date().toISOString().slice(0, 10),
                    transaction_reference: String(
                      session.payment_intent || session.id,
                    ).toUpperCase(),
                    description: "Card payment confirmed automatically by Stripe",
                  }
                : {
                    status: "failed",
                    failure_reason:
                      event.type === "checkout.session.expired"
                        ? "Checkout expired"
                        : "Payment not completed",
                  },
            )
            .eq("id", payment.id);
          if (updateError) throw updateError;
          if (paidNow) void sendReceiptEmails(payment.id);
        }
      } catch (error) {
        // Non-2xx makes Stripe retry, so a transient database error is not lost.
        return apiError(req, res, 500, `Could not record the payment: ${error.message}`);
      }
    }
    return json(req, res, 200, { received: true });
  }
  if (url.pathname.startsWith("/api/"))
    return apiError(req, res, 404, "Not found");
  if (req.method === "GET" || req.method === "HEAD")
    return serveStatic(req, res, url.pathname);
  return apiError(req, res, 404, "Not found");
}

// Serves the built Vite app from dist/, falling back to index.html for client routes.
async function serveStatic(req, res, pathname) {
  let filePath = path.join(DIST_DIR, decodeURIComponent(pathname));
  if (!filePath.startsWith(DIST_DIR)) return apiError(req, res, 403, "Forbidden");
  let stat = await fs.stat(filePath).catch(() => null);
  if (!stat || stat.isDirectory()) {
    filePath = path.join(DIST_DIR, "index.html");
    stat = await fs.stat(filePath).catch(() => null);
    if (!stat) return apiError(req, res, 404, "Not found");
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    "Cache-Control": filePath.includes(`${path.sep}assets${path.sep}`)
      ? "public, max-age=31536000, immutable"
      : "no-cache",
  });
  if (req.method === "HEAD") return res.end();
  res.end(await fs.readFile(filePath));
}

async function runDueNotificationCheck() {
  if (!resend || tenantNotificationRecipients.length === 0) return;
  for (const tenant of tenantNotificationRecipients) {
    try {
      await sendNotification({ type: "rent_due", ...tenant });
      console.log(`[notifications] Rent reminder sent to ${tenant.to}.`);
    } catch (error) {
      console.error(
        `[notifications] Rent reminder failed for ${tenant.to}:`,
        error.message,
      );
    }
  }
}

http
  .createServer((req, res) => {
    handle(req, res).catch((error) =>
      apiError(req, res, 500, `Request failed: ${error.message}`),
    );
  })
  .listen(PORT, HOST, () => {
    console.log(`Harborstone API listening on http://${HOST}:${PORT}`);
    setInterval(reconcilePendingPayments, 5 * 60 * 1000);
    setTimeout(reconcilePendingPayments, 30 * 1000);
    if (schedulerEnabled) {
      runDueNotificationCheck();
      setInterval(runDueNotificationCheck, 24 * 60 * 60 * 1000);
    }
  });
