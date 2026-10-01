import http from "node:http";
import crypto from "node:crypto";
import Stripe from "stripe";
import { Resend } from "resend";

const PORT = Number(process.env.API_PORT || 8787);
const HOST = process.env.API_HOST || "0.0.0.0";
const APP_URL = process.env.APP_URL || `http://localhost:5173`;
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;
const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;
const emailFrom =
  process.env.EMAIL_FROM || "Harborstone <onboarding@resend.dev>";
const schedulerEnabled = process.env.ENABLE_NOTIFICATION_SCHEDULER === "true";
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

function json(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Stripe-Signature",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  });
  res.end(JSON.stringify(payload));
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

async function handle(req, res) {
  if (req.method === "OPTIONS") return json(res, 204, {});
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (req.method === "GET" && url.pathname === "/api/health")
    return json(res, 200, {
      ok: true,
      stripeConfigured: Boolean(stripe),
      resendConfigured: Boolean(resend),
      schedulerEnabled,
    });
  if (
    req.method === "POST" &&
    url.pathname === "/api/create-checkout-session"
  ) {
    try {
      const body = JSON.parse((await readBody(req)) || "{}");
      if (!stripe)
        return json(res, 200, {
          demo: true,
          checkoutUrl: null,
          message:
            "Demo checkout ready. Set STRIPE_SECRET_KEY to create a real Stripe Checkout session.",
        });
      const amount = Math.round(Number(body.amountCents));
      if (!Number.isFinite(amount) || amount < 50)
        return json(res, 400, { error: "amountCents must be at least 50." });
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
      return json(res, 200, {
        demo: false,
        checkoutUrl: session.url,
        sessionId: session.id,
      });
    } catch (error) {
      return json(res, 400, { error: error.message });
    }
  }
  if (req.method === "POST" && url.pathname === "/api/send-notification") {
    try {
      const result = await sendNotification(
        JSON.parse((await readBody(req)) || "{}"),
      );
      return json(res, 200, result);
    } catch (error) {
      return json(res, 400, { error: error.message });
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
      return json(res, 400, {
        error: `Webhook verification failed: ${error.message}`,
      });
    }
    if (event.type === "checkout.session.completed")
      console.log(`[payment] Checkout completed: ${event.data.object.id}`);
    return json(res, 200, { received: true });
  }
  return json(res, 404, { error: "Not found" });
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
    handle(req, res).catch((error) => json(res, 500, { error: error.message }));
  })
  .listen(PORT, HOST, () => {
    console.log(`Harborstone API listening on http://${HOST}:${PORT}`);
    if (schedulerEnabled) {
      runDueNotificationCheck();
      setInterval(runDueNotificationCheck, 24 * 60 * 60 * 1000);
    }
  });
