// supabase/functions/stripe-webhook/index.ts
import Stripe from "npm:stripe@17";
import { createClient } from "npm:@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET")!;

// New-format API keys: a JSON object keyed by key name.
const secretKey: string = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"];

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  secretKey
);

// As of Stripe's "Basil" API version (2025-03-31+), current_period_end /
// current_period_start live on each subscription item, not on the
// subscription itself. https://docs.stripe.com/changelog/basil/2025-03-31/deprecate-subscription-current-period-start-and-end
function getCurrentPeriodEnd(subscription: Stripe.Subscription): Date | null {
  const periodEnd = subscription.items.data[0]?.current_period_end;
  return periodEnd ? new Date(periodEnd * 1000) : null;
}

// supabase-js returns database errors instead of throwing them. Throw, so the
// webhook answers 500 and Stripe sends the event again.
function check<T extends { error: unknown }>(result: T): T {
  if (result.error) throw result.error;
  return result;
}

Deno.serve(async (req) => {
  const signature = req.headers.get("Stripe-Signature")!;
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
  } catch (err) {
    console.error("Signature verification failed:", err.message);
    return new Response(`Webhook error: ${err.message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.client_reference_id!;
        const subscriptionId = session.subscription as string;
        const customerId = session.customer as string;

        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const priceId = subscription.items.data[0].price.id;
        const plan = priceIdToPlan(priceId);

        check(await admin.from("subscriptions").upsert({
          user_id: userId,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          plan,
          status: subscription.status,
          current_period_end: getCurrentPeriodEnd(subscription),
        }));
        check(await admin.from("profiles").update({ has_access: true }).eq("user_id", userId));
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const { data: row } = check(await admin
          .from("subscriptions")
          .select("user_id")
          .eq("stripe_subscription_id", subscription.id)
          .maybeSingle());
        if (!row) break;

        const isActive = ["active", "trialing"].includes(subscription.status);
        check(await admin
          .from("subscriptions")
          .update({
            status: subscription.status,
            current_period_end: getCurrentPeriodEnd(subscription),
          })
          .eq("stripe_subscription_id", subscription.id));
        check(await admin.from("profiles").update({ has_access: isActive }).eq("user_id", row.user_id));
        break;
      }

      // Fires on the very first payment AND on every successful renewal
      // (weekly/monthly/annual). This is the most reliable place to refresh
      // current_period_end after a renewal, since subscription.updated isn't
      // guaranteed to fire for every renewal cycle in the same way.
      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = invoice.subscription as string | null;
        if (!subscriptionId) break; // e.g. one-off invoice, not subscription-related

        const subscription = await stripe.subscriptions.retrieve(subscriptionId);

        const { data: row } = check(await admin
          .from("subscriptions")
          .select("user_id")
          .eq("stripe_subscription_id", subscription.id)
          .maybeSingle());
        if (!row) break;

        check(await admin
          .from("subscriptions")
          .update({
            status: subscription.status,
            current_period_end: getCurrentPeriodEnd(subscription),
          })
          .eq("stripe_subscription_id", subscription.id));

        // Renewal succeeded, so make sure access is (still) on.
        check(await admin.from("profiles").update({ has_access: true }).eq("user_id", row.user_id));
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = invoice.subscription as string | null;
        if (!subscriptionId) break;

        const { data: row } = check(await admin
          .from("subscriptions")
          .select("user_id")
          .eq("stripe_subscription_id", subscriptionId)
          .maybeSingle());

        console.warn("Invoice payment failed", {
          subscriptionId,
          userId: row?.user_id,
          attemptCount: invoice.attempt_count,
          nextPaymentAttempt: invoice.next_payment_attempt,
        });

        // Don't flip has_access here — Stripe will retry per your dashboard's
        // retry schedule, and customer.subscription.updated already handles
        // the actual access cutoff once the subscription moves to
        // past_due/canceled/unpaid. This is just a hook for notifying the
        // user their payment failed, e.g.:
        //
        // if (row?.user_id) {
        //   await sendPaymentFailedEmail(row.user_id, invoice.next_payment_attempt);
        // }
        break;
      }
    }
  } catch (err) {
    // Log but still return 200 only if you WANT Stripe to stop retrying.
    // Returning 500 here tells Stripe to retry the event later, which is
    // usually what you want for a transient DB error.
    console.error("Error handling webhook event:", event.type, err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), { status: 200 });
});

function priceIdToPlan(priceId: string): string {
  const map: Record<string, string> = {
    [Deno.env.get("STRIPE_PRICE_WEEKLY")!]: "weekly",
    [Deno.env.get("STRIPE_PRICE_MONTHLY")!]: "monthly",
    [Deno.env.get("STRIPE_PRICE_ANNUAL")!]: "annual",
  };
  return map[priceId] ?? "unknown";
}
