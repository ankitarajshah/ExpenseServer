import { CountryCode, Products } from "plaid";
import { PlaidItem, PlaidTransaction } from "../models";
import { AppError } from "../utils/AppError";
import { encrypt, decrypt } from "../utils/encryption";
import { getPlaidClient } from "../config/plaid";
import sequelize from "../config/sequelize";
import * as AuditLogService from "./auditLogService";

interface ActionMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export const createLinkToken = async (userId: string) => {
  const client = getPlaidClient();
  const response = await client.linkTokenCreate({
    user: { client_user_id: userId },
    client_name: "DailyExp",
    products: [Products.Transactions],
    country_codes: [CountryCode.Us],
    language: "en",
  });
  return response.data.link_token;
};

export const exchangePublicToken = async (
  userId: string,
  publicToken: string,
  meta: ActionMeta
) => {
  const client = getPlaidClient();
  const exchangeResponse = await client.itemPublicTokenExchange({ public_token: publicToken });
  const { access_token: accessToken, item_id: plaidItemId } = exchangeResponse.data;

  // Sandbox test institutions still have a real institution_id/name on the
  // Item — fetched here just for display, not required for the token to work.
  let institutionId: string | null = null;
  let institutionName: string | null = null;
  try {
    const itemResponse = await client.itemGet({ access_token: accessToken });
    institutionId = itemResponse.data.item.institution_id ?? null;
    if (institutionId) {
      const institutionResponse = await client.institutionsGetById({
        institution_id: institutionId,
        country_codes: [CountryCode.Us],
      });
      institutionName = institutionResponse.data.institution.name;
    }
  } catch {
    // Cosmetic lookup only — a failure here shouldn't block linking the item.
  }

  return sequelize.transaction(async (transaction) => {
    const item = await PlaidItem.create(
      {
        userId,
        plaidItemId,
        accessTokenEncrypted: encrypt(accessToken),
        institutionId,
        institutionName,
        status: "active",
      },
      { transaction }
    );

    await AuditLogService.record(
      {
        actorUserId: userId,
        action: "plaid.item_linked",
        targetType: "PlaidItem",
        targetId: item.id,
        metadata: { institutionName },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      transaction
    );

    return item;
  });
};

export const listItems = async (userId: string) => {
  return PlaidItem.findAll({ where: { userId }, order: [["createdAt", "DESC"]] });
};

export const listTransactions = async (userId: string) => {
  return PlaidTransaction.findAll({ where: { userId }, order: [["date", "DESC"]] });
};

const getOwnedItem = async (plaidItemDbId: string, userId: string) => {
  const item = await PlaidItem.findOne({ where: { id: plaidItemDbId, userId } });
  if (!item) {
    throw new AppError("Bank connection not found.", 404);
  }
  return item;
};

// Sandbox transaction sync is triggered by this explicit call rather than a
// webhook — webhooks need a publicly reachable URL, which local dev doesn't
// have, so a manual "Sync" button is the only path that's actually testable
// end to end here. `next_cursor` isn't persisted since sandbox test data is
// static and small; every sync just re-fetches from the start.
export const syncTransactions = async (
  plaidItemDbId: string,
  userId: string,
  meta: ActionMeta
) => {
  const item = await getOwnedItem(plaidItemDbId, userId);
  const client = getPlaidClient();
  const accessToken = decrypt(item.accessTokenEncrypted);

  let cursor: string | undefined;
  let hasMore = true;
  const added: Awaited<ReturnType<typeof client.transactionsSync>>["data"]["added"] = [];
  while (hasMore) {
    const response = await client.transactionsSync({
      access_token: accessToken,
      cursor,
    });
    added.push(...response.data.added);
    cursor = response.data.next_cursor;
    hasMore = response.data.has_more;
  }

  return sequelize.transaction(async (transaction) => {
    for (const t of added) {
      await PlaidTransaction.upsert(
        {
          userId,
          plaidItemId: item.id,
          plaidTransactionId: t.transaction_id,
          accountName: t.account_owner ?? null,
          name: t.name,
          amount: t.amount,
          isoCurrencyCode: t.iso_currency_code ?? null,
          date: t.date,
          pending: t.pending,
        },
        { transaction }
      );
    }

    await AuditLogService.record(
      {
        actorUserId: userId,
        action: "plaid.transactions_synced",
        targetType: "PlaidItem",
        targetId: item.id,
        metadata: { count: added.length },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      transaction
    );

    return { synced: added.length };
  });
};

export const removeItem = async (plaidItemDbId: string, userId: string, meta: ActionMeta) => {
  const item = await getOwnedItem(plaidItemDbId, userId);
  const client = getPlaidClient();

  try {
    await client.itemRemove({ access_token: decrypt(item.accessTokenEncrypted) });
  } catch {
    // Sandbox items can already be in a removed/errored state on Plaid's
    // side (e.g. re-removing after a previous partial failure) — the local
    // cleanup below is what actually matters to the user.
  }

  await sequelize.transaction(async (transaction) => {
    await PlaidTransaction.destroy({ where: { plaidItemId: item.id }, transaction });
    await item.destroy({ transaction });

    await AuditLogService.record(
      {
        actorUserId: userId,
        action: "plaid.item_removed",
        targetType: "PlaidItem",
        targetId: item.id,
        metadata: { institutionName: item.institutionName },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      transaction
    );
  });
};
