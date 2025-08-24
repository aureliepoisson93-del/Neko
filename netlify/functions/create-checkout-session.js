// netlify/functions/create-checkout-session.js
// Crée une session Stripe Checkout (paiement unique) via une Function Netlify.

import Stripe from "stripe";

export const handler = async (event) => {
  // N'accepte que le POST
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Méthode non autorisée. Utilisez POST." }),
    };
  }

  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: "Variable STRIPE_SECRET_KEY manquante" }),
    };
  }

  const stripe = new Stripe(secret, { apiVersion: "2023-10-16" });

  // Reconstitue l'origine (https://tonsite.netlify.app) pour les URLs de redirection
  const proto = event.headers["x-forwarded-proto"] || "https";
  const host =
    event.headers["x-forwarded-host"] || event.headers.host || "localhost";
  const origin = `${proto}://${host}`;

  // Optionnel : permettre de passer des valeurs dynamiques depuis le client
  // body JSON attendu: { amount_cents, currency, product_name, quantity }
  let payload = {};
  try {
    payload = event.body ? JSON.parse(event.body) : {};
  } catch {
    // ignore si pas un JSON
  }

  const amount = Number(payload.amount_cents) || 3000; // 30,00 € par défaut
  const currency = (payload.currency || "eur").toLowerCase();
  const productName =
    payload.product_name || "Réservation pet-sitting (acompte)";
  const quantity = Number(payload.quantity) || 1;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency,
            product_data: { name: productName },
            unit_amount: amount, // en centimes
          },
          quantity,
        },
      ],
      success_url: `${origin}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cancel.html`,
      metadata: {
        project: "neko-pet-sitting",
      },
    });

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: session.id }),
    };
  } catch (err) {
    console.error("Stripe error:", err);
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message }),
    };
  }
};
