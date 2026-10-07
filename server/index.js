import "dotenv/config";
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { Resend } from "resend";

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

function json(req, res, status, payload) {
  const origin = req.headers.origin?.replace(/\/$/, "");
  res.writeHead(status, {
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
    const error = new Error("Sign in as the property manager to invite tenants.");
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
    const error = new Error("Only a property manager can invite tenant accounts.");
    error.status = 403;
    throw error;
  }
  return authData.user;
}

async function handle(req, res) {
  if (req.method === "OPTIONS") return json(req, res, 204, {});
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (req.method === "GET" && url.pathname === "/api/health")
    return json(req, res, 200, {
      ok: true,
      stripeConfigured: Boolean(stripe),
      resendConfigured: Boolean(resend),
      schedulerEnabled,
      supabaseConfigured: Boolean(supabaseAdmin),
    });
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
      const tenantId =
        typeof body.tenantId === "string" ? body.tenantId : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(tenantId)) {
        return apiError(req, res, 400, "A valid tenant record is required.");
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

      const { data: tenant, error: tenantError } = await supabaseAdmin
        .from("tenants")
        .select("id, manager_id, property_id")
        .eq("id", tenantId)
        .eq("auth_user_id", authData.user.id)
        .maybeSingle();
      if (tenantError) throw tenantError;
      if (!tenant) {
        return apiError(req, res, 403, "This tenant account is not linked to that rental record.");
      }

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
  if (
    req.method === "POST" &&
    url.pathname === "/api/create-checkout-session"
  ) {
    try {
      const body = JSON.parse((await readBody(req)) || "{}");
      if (!stripe)
        return json(req, res, 200, {
          demo: true,
          checkoutUrl: null,
          message:
            "Demo checkout ready. Set STRIPE_SECRET_KEY to create a real Stripe Checkout session.",
        });
      const amount = Math.round(Number(body.amountCents));
      if (!Number.isFinite(amount) || amount < 50)
        return apiError(req, res, 400, "amountCents must be at least 50.");
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [
          {
            price_data: {
              currency: body.currency || "kes",
              product_data: {
                name: body.description || "Residential rent payment",
              },
              unit_amount: amount,
            },
            quantity: 1,
          },
        ],
        success_url: `${APP_URL}/?payment=success`,
        cancel_url: `${APP_URL}/?payment=cancelled`,
        customer_email: body.email || undefined,
        metadata: {
          tenantId: body.tenantId || "",
          propertyId: body.propertyId || "",
          paymentType: body.paymentType || "rent",
        },
      });
      return json(req, res, 200, {
        demo: false,
        checkoutUrl: session.url,
        sessionId: session.id,
      });
    } catch (error) {
      return apiError(req, res, 400, error.message);
    }
  }
  if (req.method === "POST" && url.pathname === "/api/send-notification") {
    try {
      const result = await sendNotification(
        JSON.parse((await readBody(req)) || "{}"),
      );
      return json(req, res, 200, result);
    } catch (error) {
      return apiError(req, res, 400, error.message);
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
          : JSON.parse(raw);
    } catch (error) {
      return apiError(req, res, 400, `Webhook verification failed: ${error.message}`);
    }
    if (event.type === "checkout.session.completed")
      console.log(`[payment] Checkout completed: ${event.data.object.id}`);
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
    if (schedulerEnabled) {
      runDueNotificationCheck();
      setInterval(runDueNotificationCheck, 24 * 60 * 60 * 1000);
    }
  });
