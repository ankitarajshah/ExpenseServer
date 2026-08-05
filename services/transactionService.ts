import { Transaction } from "../models/transaction";
import { Category } from "../models";
import { TransactionTag } from "../models/transactiontag";
import { Account } from "../models";
import { Tag } from "../models";
import { Person } from "../models";
import { Op, UniqueConstraintError } from "sequelize";
import type { Transaction as SequelizeTransaction } from "sequelize";
import sequelize from "../config/sequelize";
interface UpdateTransactionData {
  title: string;
  date: string;
  amount: number | null;
  categoryId: string | null;
  personId: string;
  transactionType: string | null;
  tags: string[];
  accountId: string;
  status: "completed" | "pending" | "later";
}
interface GetTransactionsParams {
  order: [string, "ASC" | "DESC"];
  page: number;
  size: number;
  status?: string;
  query?: string;
}

export const createTransaction = async (
  transactionData: {
    title: string;
    date: string;
    amount?: number | null;
    categoryId?: string;
    personId?: string | null;
    transactionType?: string | null;
    tags?: string[];
    accountId?: string;
    status: "completed" | "pending" | "later";
  },
  userId: string
) => {
  const {
    title,
    amount,
    status,
    date,
    transactionType,
    accountId,
    categoryId,
    personId,
    tags,
  } = transactionData;

  const transactionDate = typeof date === "string" ? new Date(date) : date;
  const accountIdString = Array.isArray(accountId) ? accountId[0] : accountId;

  // The transaction row and its tag links must be all-or-nothing: without
  // this, a failure inside upsertTransactionTag (e.g. a duplicate tag
  // title — see findOrCreateTagId) left the just-created Transaction row
  // committed and orphaned (no tags, invisible mistake) while the client
  // was told the whole request failed with a 500.
  return sequelize.transaction(async (t) => {
    const newTransaction = await Transaction.create(
      {
        title,
        amount,
        status,
        date: transactionDate,
        transactionType,
        accountId: accountIdString,
        categoryId,
        personId: personId ?? undefined,
        userId,
      },
      { transaction: t }
    );

    if (tags && tags.length > 0) {
      const tagData = tags.map((item: any) => {
        const isExistingTag =
          item.value?.includes("-") || item.id?.includes("-");
        return {
          id: isExistingTag ? item.value || item.id : undefined,
          name: !isExistingTag ? item.label : undefined,
        };
      });

      await upsertTransactionTag(newTransaction.id, tagData, userId, t);
    }

    return newTransaction;
  });
};

export const getTransactions = async ({
  query,
  page,
  size,
  status,
  order,
  userId,
}: {
  query?: string;
  page: number;
  size: number;
  status?: string;
  order: [string, "ASC" | "DESC"];
  userId: string;
}) => {
  const filters: any = { userId };

  if (query) {
    const conditions = query
      .split(" AND ")
      .map((condition: string) => {
        const regex = /(\w+\.\w+)\s*(LIKE|<=|>=|=)\s*'?([^']+)'?/;
        const dateRegex = /(\w+\.\w+)\s*(>=|<=|=)\s*'(\d{4}-\d{2}-\d{2})'/; // Regex for date

        // Check for regular field conditions (like title, amount, etc.)
        const match = condition.match(regex);
        if (match) {
          const field = match[1];
          const operator = match[2];
          const value = match[3];

          if (field === "transaction.title" && operator === "LIKE") {
            return { title: { [Op.like]: `%${value}%` } };
          } else if (field === "category.id" && operator === "=") {
            return { "$category.id$": { [Op.eq]: value } };
          } else if (field === "category.parentId" && operator === "=") {
            return { "$category.parentId$": { [Op.eq]: value } };
          } else if (field === "transaction.amount") {
            if (operator === "=")
              return { amount: { [Op.eq]: parseFloat(value) } };
            if (operator === "<=")
              return { amount: { [Op.lte]: parseFloat(value) } };
            if (operator === ">=")
              return { amount: { [Op.gte]: parseFloat(value) } };
          }
        }

        // Check for date-based conditions
        const dateMatch = condition.match(dateRegex);
        if (dateMatch) {
          const field = dateMatch[1];
          const operator = dateMatch[2];
          const dateValue = dateMatch[3];

          if (field === "transaction.date") {
            if (operator === ">=")
              return { date: { [Op.gte]: new Date(dateValue) } };
            if (operator === "<=")
              return { date: { [Op.lte]: new Date(dateValue) } };
            if (operator === "=")
              return { date: { [Op.eq]: new Date(dateValue) } };
          }
        }
      })
      .filter(Boolean);

    if (conditions.length > 0) {
      filters[Op.and] = conditions;
    } else {
      console.warn("Invalid query format, returning empty results.");
      return status === "all"
        ? {
            transactions: [],
            totalItems: 0,
            totalPages: 0,
            currentPage: page,
            limit: size,
          }
        : { [status || "unknown"]: [] };
    }
  }

  const offset = (page - 1) * size;
  const isAll = !status || status === "all";

  // ✅ Unified pagination for "all"
  if (isAll) {
    const result = await Transaction.findAndCountAll({
      where: {
        ...filters,
        status: { [Op.in]: ["pending", "completed", "later"] },
      },
      limit: size,
      offset,
      order,
      include: [
        {
          model: Category,
          as: "category",
          attributes: ["id", "name", "parentId"],
          include: [
            { model: Category, as: "parent", attributes: ["id", "name"] },
          ],
        },
        { model: Account, as: "account", attributes: ["id", "name"] },
        { model: Person, as: "person", attributes: ["id", "name"] },
      ],
    });

    return {
      transactions: result.rows.map((transaction) =>
        transaction.get({ plain: true })
      ),
      totalItems: result.count,
      totalPages: Math.ceil(result.count / size),
      currentPage: page,
      limit: size,
    };
  }

  // ✅ Paginated fetch for specific status tab
  const result = await Transaction.findAndCountAll({
    where: { ...filters, status },
    limit: size,
    offset,
    order,
    include: [
      {
        model: Category,
        as: "category",
        attributes: ["id", "name", "parentId"],
        include: [
          { model: Category, as: "parent", attributes: ["id", "name"] },
        ],
      },
      { model: Account, as: "account", attributes: ["id", "name"] },
      { model: Person, as: "person", attributes: ["id", "name"] },
    ],
  });

  return {
    [status]: {
      transactions: result.rows.map((transaction) =>
        transaction.get({ plain: true })
      ),
      totalItems: result.count,
      totalPages: Math.ceil(result.count / size),
      currentPage: page,
      limit: size,
    },
  };
};

export const getTransactionById = async (transactionId: string, userId: string) => {
  try {
    // Returning null (not throwing) for "not found" lets every caller's
    // existing `if (!transaction) return 404` check actually run — this
    // used to throw here instead, so that branch was dead code and a
    // lookup of a nonexistent ID surfaced as a 500 everywhere this is
    // called (getTransactionById route, and the existence checks inside
    // updateTransaction/updateTransaction's controller).
    return await Transaction.findOne({
      where: { id: transactionId, userId },
      include: [
        { model: Category, as: "category" },
        { model: Person, as: "person" },
        { model: Account, as: "account" },
        {
          model: Tag,
          as: "tags",
          through: { attributes: [] },
        },
      ],
    });
  } catch (error) {
    console.error(
      `Failed to fetch transaction with ID ${transactionId}:`,
      error
    );
    throw new Error("Failed to fetch transaction");
  }
};

export const updateTransaction = async (
  transactionId: string,
  updateData: UpdateTransactionData,
  userId: string
): Promise<number> => {
  try {
    const transaction = await Transaction.findOne({
      where: { id: transactionId, userId },
    });
    if (!transaction) {
      throw new Error(`Transaction with ID ${transactionId} not found`);
    }
    if (updateData.categoryId) {
      const categoryId = updateData.categoryId;
      const category = await Category.findOne({ where: { id: categoryId, userId } });
      if (!category) {
        throw new Error(`Category with ID ${categoryId} not found`);
      }

      updateData.categoryId = categoryId;
    }
    const personId =
      Array.isArray(updateData.personId) && updateData.personId.length > 0
        ? updateData.personId[0]
        : updateData.personId;

    // `=== undefined` (not `??`) is deliberate: `??` treats an explicit
    // `null` from the client the same as a field that was never sent,
    // silently reverting it back to the existing value. That made it
    // impossible to ever clear a nullable field (amount, categoryId,
    // transactionType, accountId, personId) via update — e.g. TransactionForm's
    // "Handle Later" path sends `amount: formData.amount || null` intending
    // to clear it, but the old value always won instead.
    const keepIfUndefined = <T>(incoming: T | undefined, existing: T): T =>
      incoming === undefined ? existing : incoming;

    const updatedData: any = {
      title: keepIfUndefined(updateData.title, transaction.title),
      amount: keepIfUndefined(updateData.amount, transaction.amount),
      date: updateData.date === undefined ? transaction.date : updateData.date,
      categoryId: keepIfUndefined(updateData.categoryId, transaction.categoryId),
      transactionType: keepIfUndefined(
        updateData.transactionType,
        transaction.transactionType
      ),
      status: updateData.status,
      accountId: keepIfUndefined(updateData.accountId, transaction.accountId),
      personId: keepIfUndefined(personId, transaction.personId),
      tags: updateData.tags ?? [],
    };
    if (updateData.status === "later") {
      updatedData.status = "later";
    }

    // Same all-or-nothing reasoning as createTransaction: the field update
    // and the tag sync must commit or fail together, or a tag-creation
    // failure leaves the field changes silently persisted while the client
    // is told the whole update failed.
    const updatedCount = await sequelize.transaction(async (t) => {
      const [count] = await Transaction.update(updatedData, {
        where: { id: transactionId, userId },
        transaction: t,
      });

      if (updateData.tags) {
        const tagData = updateData.tags.map((item: any) => {
          const isExistingTag =
            item.value?.includes("-") || item.id?.includes("-");
          return {
            id: isExistingTag ? item.value || item.id : undefined,
            name: !isExistingTag ? item.label : undefined,
          };
        });

        await upsertTransactionTag(transactionId, tagData, userId, t);
      }

      return count;
    });

    return updatedCount;
  } catch (error) {
    console.error(
      `Error updating transaction with ID ${transactionId}: `,
      error
    );
    throw new Error("Failed to update transaction");
  }
};

// The tag picker sends a "new" tag whenever the user types a title instead
// of selecting an existing option from the dropdown — but nothing stops
// that typed title from exactly matching a tag that already exists. Tag.title
// is unique per-user, so a blind Tag.create() there throws for a repeat
// title. findOrCreate reuses the existing tag in that case instead of
// crashing; the extra catch handles the narrow race where two concurrent
// requests both miss the initial lookup and both attempt to create the
// same new title.
const findOrCreateTagId = async (
  title: string,
  userId: string,
  t: SequelizeTransaction
): Promise<string> => {
  try {
    const [tag] = await Tag.findOrCreate({
      where: { title, userId },
      defaults: { title, userId },
      transaction: t,
    });
    return tag.id;
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      const existing = await Tag.findOne({ where: { title, userId }, transaction: t });
      if (existing) {
        return existing.id;
      }
    }
    console.error(`Failed to create new tag ${title}: `, error);
    throw new Error("Failed to create new tag");
  }
};

export const upsertTransactionTag = async (
  transactionId: string,
  tagData: Array<{ id?: string; name?: string }>,
  userId: string,
  existingTransaction?: SequelizeTransaction
): Promise<void> => {
  const run = async (t: SequelizeTransaction) => {
    const existingTagRefs = tagData.filter((tag) => tag.id);
    const newTagsData = tagData.filter((tag) => !tag.id);

    const newTags = await Promise.all(
      newTagsData.map((tag) => findOrCreateTagId(tag.name ?? "", userId, t))
    );

    const candidateExistingIds = existingTagRefs
      .map((tag) => tag.id!)
      .filter((id) => id !== undefined);

    // Verify every "existing" tag id actually belongs to this user before
    // linking it to the transaction — without this, a client could attach
    // another tenant's tag by id, guessed or reused from elsewhere.
    // Non-matching ids are silently dropped rather than rejecting the whole
    // save, matching how this code already tolerates malformed tag entries.
    const verifiedExistingIds =
      candidateExistingIds.length > 0
        ? (
            await Tag.findAll({
              where: { id: candidateExistingIds, userId },
              transaction: t,
            })
          ).map((tag) => tag.id)
        : [];

    const allTagIds = [...verifiedExistingIds, ...newTags];

    await TransactionTag.destroy({
      where: { transactionId },
      transaction: t,
    });

    await Promise.all(
      allTagIds.map((tagId) =>
        TransactionTag.upsert(
          {
            transactionId,
            tagId,
          },
          { transaction: t }
        )
      )
    );
  };

  try {
    // Nest into the caller's transaction when one is provided (createTransaction/
    // updateTransaction pass their own, so tag failures roll back the whole
    // request) instead of always opening a second, independent transaction.
    if (existingTransaction) {
      await run(existingTransaction);
    } else {
      await sequelize.transaction(run);
    }
  } catch (error) {
    console.error(`Failed to update transaction tags: `, error);
    throw new Error("Failed to update transaction tags");
  }
};

export const deleteTransaction = async (
  transactionId: string,
  userId: string
): Promise<{ success: boolean }> => {
  try {
    const transaction = await Transaction.findOne({
      where: { id: transactionId, userId },
    });

    if (!transaction) {
      console.error(`Transaction with ID ${transactionId} not found`);
      return { success: false };
    }

    const deletedCount = await Transaction.destroy({
      where: { id: transactionId, userId },
    });
    return { success: deletedCount > 0 };
  } catch (error) {
    console.error(
      `Failed to delete transaction with ID ${transactionId}: `,
      error
    );
    return { success: false };
  }
};
