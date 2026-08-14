import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";

let client: PlaidApi | null = null;

// Hardcoded to Sandbox — this integration is scoped to free, synthetic test
// data only. Throwing here rather than silently falling back (unlike
// mailer.ts's dev fallback) means a stray PLAID_ENV=production can never
// accidentally point this at real bank data.
export const getPlaidClient = (): PlaidApi => {
  if (client) return client;

  const env = process.env.PLAID_ENV || "sandbox";
  if (env !== "sandbox") {
    throw new Error(`Plaid integration is Sandbox-only; got PLAID_ENV="${env}".`);
  }
  if (!process.env.PLAID_CLIENT_ID || !process.env.PLAID_SECRET) {
    throw new Error("PLAID_CLIENT_ID / PLAID_SECRET are not set.");
  }

  const configuration = new Configuration({
    basePath: PlaidEnvironments.sandbox,
    baseOptions: {
      headers: {
        "PLAID-CLIENT-ID": process.env.PLAID_CLIENT_ID,
        "PLAID-SECRET": process.env.PLAID_SECRET,
      },
    },
  });
  client = new PlaidApi(configuration);
  return client;
};
