import { Transaction } from "../models/transaction";
import { Category } from "../models";
import { TransactionTag } from "../models/transactiontag";
import { Account } from "../models";
import { Tag } from "../models";
import { Person } from "../models";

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
}
export class TransactionService {
  static async createTransaction(transactionData: {
    title: string;
    date: string;
    amount?: number | null;
    categoryId?: string;
    personId?: string | null;
    transactionType?: string | null;
    tags?: string[];
    accountId?: string;
    status: "completed" | "pending" | "later";
  }) {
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

    console.log("Creating transaction with accountId:", accountIdString);

    const newTransaction = await Transaction.create({
      title,
      amount,
      status,
      date: transactionDate,
      transactionType,
      accountId: accountIdString,
      categoryId,
      personId: personId ?? undefined,
      tags,
    });

    return newTransaction;
  }

  static async getTransactions({
    order = ["date", "DESC"],
    page,
    size,
    status,
  }: GetTransactionsParams) {
    try {
      const filters: any = {};
      if (status) filters.status = status;
      const offset = (page - 1) * size;

      const transcount = await Transaction.findAndCountAll({
        where: filters,
        limit: size,
        offset,
        order: [order],
      });

      return {
        transactions: transcount.rows,
        totalItems: transcount.count,
        totalPages: Math.ceil(transcount.count / size),
        currentPage: page,
      };
    } catch (error) {
      console.error("Error fetching transactions:", error);
      throw new Error("Failed to fetch transactions");
    }
  }
  static async getTransactionById(transactionId: string) {
    try {
      const transaction = await Transaction.findByPk(transactionId, {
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

      if (!transaction) {
        console.error(`Transaction with ID ${transactionId} not found`);
        throw new Error(`Transaction with ID ${transactionId} not found`);
      }
      return transaction;
    } catch (error) {
      console.error(
        `Failed to fetch transaction with ID ${transactionId}:`,
        error
      );
      throw new Error("Failed to fetch transaction");
    }
  }

  static async updateTransaction(
    transactionId: string,
    updateData: UpdateTransactionData
  ): Promise<number> {
    try {
      const transaction = await Transaction.findByPk(transactionId);
      if (!transaction) {
        throw new Error(`Transaction with ID ${transactionId} not found`);
      }
      if (updateData.categoryId) {
        const categoryId = updateData.categoryId;
        const category = await Category.findByPk(categoryId);
        if (!category) {
          throw new Error(`Category with ID ${categoryId} not found`);
        }
        console.log("Category ID validated:", categoryId);
        updateData.categoryId = categoryId;
      }
      const personId =
        Array.isArray(updateData.personId) && updateData.personId.length > 0
          ? updateData.personId[0]
          : updateData.personId;

      const updatedData: any = {
        title: updateData.title ?? transaction.title,
        amount: updateData.amount ?? transaction.amount,
        categoryId: updateData.categoryId ?? transaction.categoryId,
        transactionType:
          updateData.transactionType ?? transaction.transactionType,
        status: updateData.status,
        accountId: updateData.accountId ?? transaction.accountId,
        personId: personId ?? transaction.personId,
        tags: updateData.tags ?? [],
      };
      if (updateData.status === "later") {
        updatedData.status = "later";
      }
      console.log("Final updated data:", updatedData);
      const [updatedCount] = await Transaction.update(updatedData, {
        where: { id: transactionId },
      });

      if (updateData.tags) {
        console.log("Processing tags:", updateData.tags);
        const tagData = updateData.tags.map((item: any) => {
          const isExistingTag =
            item.value?.includes("-") || item.id?.includes("-");
          return {
            id: isExistingTag ? item.value || item.id : undefined,
            name: !isExistingTag ? item.label : undefined,
          };
        });
        console.log("Tag data to upsert:", tagData);
        await TransactionService.upsertTransactionTag(transactionId, tagData);
        console.log("Tags upserted for transaction ID", transactionId);
      }

      console.log("Transaction updated successfully");
      return updatedCount;
    } catch (error) {
      console.error(
        `Error updating transaction with ID ${transactionId}: `,
        error
      );
      throw new Error("Failed to update transaction");
    }
  }

  static async upsertTransactionTag(
    transactionId: string,
    tagData: Array<{ id?: string; name?: string }>
  ): Promise<void> {
    try {
      const existingTags = tagData.filter((tag) => tag.id);
      const newTagsData = tagData.filter((tag) => !tag.id);

      const newTags = await Promise.all(
        newTagsData.map(async (tag) => {
          try {
            const createdTag = await Tag.create({ title: tag.name ?? "" });
            return createdTag.id;
          } catch (error) {
            console.error(`Failed to create new tag ${tag.name}: `, error);
            throw new Error("Failed to create new tag");
          }
        })
      );

      const allTagIds = [
        ...existingTags.map((tag) => tag.id!).filter((id) => id !== undefined),
        ...newTags,
      ];

      await TransactionTag.destroy({
        where: { transactionId },
      });

      await Promise.all(
        allTagIds.map((tagId) =>
          TransactionTag.upsert({
            transactionId,
            tagId,
          })
        )
      );

      console.log(`Tags updated for transaction ${transactionId}`);
    } catch (error) {
      console.error(`Failed to update transaction tags: `, error);
      throw new Error("Failed to update transaction tags");
    }
  }

  static async deleteTransaction(
    transactionId: string
  ): Promise<{ success: boolean }> {
    try {
      const transaction = await Transaction.findByPk(transactionId);

      if (!transaction) {
        console.error(`Transaction with ID ${transactionId} not found`);
        return { success: false };
      }

      const deletedCount = await Transaction.destroy({
        where: { id: transactionId },
      });
      return { success: deletedCount > 0 };
    } catch (error) {
      console.error(
        `Failed to delete transaction with ID ${transactionId}: `,
        error
      );
      return { success: false };
    }
  }
}
