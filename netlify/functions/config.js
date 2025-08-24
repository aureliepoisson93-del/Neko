// netlify/functions/config.js

export const handler = async () => {
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;

  if (!publishableKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Missing STRIPE_PUBLISHABLE_KEY" }),
    };
  }

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publishableKey }),
  };
};
