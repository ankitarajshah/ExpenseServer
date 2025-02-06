import { Transaction } from "../models/transaction";
import { Category } from "../models";
import { TransactionTag } from "../models/transactiontag";
import { Account } from "../models";
import { Tag } from "../models";
import { Person } from "../models";
import { Op } from "sequelize";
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
    query,
    page,
    size,
    status,
    order,
  }: {
    query?: string;
    page: number;
    size: number;
    status?: string;
    order: [string, "ASC" | "DESC"];
  }) {
    const filters: any = {};

    console.log("Incoming Parameters:", { query, page, size, status, order });

    // Apply status filter if provided
    if (status) {
      filters.status = status;
    }

    console.log("Filters after applying status:", filters);

    // Query parsing logic
    if (query) {
      const conditions = query
        .split(" AND ")
        .map((condition: string) => {
          const regex = /(\w+\.\w+)\s*(LIKE|<=|>=|=)\s*'?([^']+)'?/;
          const match = condition.match(regex);

          if (match) {
            const field = match[1];
            const operator = match[2];
            const value = match[3];

            console.log("Parsed condition:", { field, operator, value });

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
        })
        .filter(Boolean);

      if (conditions.length > 0) {
        filters[Op.and] = conditions;
        console.log("Filters after applying conditions:", filters);
      } else {
        console.log("Invalid query format");
        throw new Error("Invalid query format");
      }
    }

    const offset = (page - 1) * size;
    console.log("Offset for pagination:", offset);

    // Determine which statuses to fetch
    const statusesToFetch = status
      ? [status]
      : ["pending", "completed", "later"];

    const statusResults: { [key: string]: any } = {};

    // Fetch transactions separately for each status
    await Promise.all(
      statusesToFetch.map(async (statusItem) => {
        console.log(`Fetching transactions for status: ${statusItem}`);

        const result = await Transaction.findAndCountAll({
          where: { ...filters, status: statusItem },
          limit: size,
          offset,
          order: [order],
          include: [
            {
              model: Category,
              as: "category",
              attributes: ["id", "name", "parentId"],
              include: [
                {
                  model: Category,
                  as: "parent",
                  attributes: ["id", "name"],
                },
              ],
            },
            {
              model: Account,
              as: "account", // Assuming the association is named "account"
              attributes: ["id", "name"], // Fetching the account name
            },
            {
              model: Person,
              as: "person", // Assuming the association is named "person"
              attributes: ["id", "name"], // Fetching the person name
            },
          ],
        });

        console.log(`Result for ${statusItem}:`, result);

        statusResults[statusItem] = {
          transactions: result.rows,
          totalItems: result.count,
          totalPages: Math.ceil(result.count / size),
          currentPage: page,
          limit: size,
        };
      })
    );

    console.log("Final status results:", statusResults);
    return statusResults;
  }

  // static async getTransactions({
  //   query,
  //   page,
  //   size,
  //   status,
  //   order,
  // }: {
  //   query?: string;
  //   page: number;
  //   size: number;
  //   status?: string;
  //   order: [string, "ASC" | "DESC"];
  // }) {
  //   const filters: any = {};

  //   if (status) {
  //     filters.status = status;
  //   }
  //   console.log({ filters });
  //   if (query) {
  //     const conditions = query
  //       .split(" AND ")
  //       .map((condition: string) => {
  //         const regex = /(\w+\.\w+)\s*(LIKE|<=|>=|=)\s*'?([^']+)'?/;
  //         const match = condition.match(regex);

  //         if (match) {
  //           const field = match[1];
  //           const operator = match[2];
  //           const value = match[3];

  //           if (field === "transaction.title" && operator === "LIKE") {
  //             return { title: { [Op.like]: `%${value}%` } };
  //           } else if (field === "category.id" && operator === "=") {
  //             return { "$category.id$": { [Op.eq]: value } }; // Filter by category ID
  //           } else if (field === "category.parentId" && operator === "=") {
  //             return { "$category.parentId$": { [Op.eq]: value } }; // Filter by parent category ID
  //           } else if (field === "transaction.amount" && operator === "=") {
  //             return { amount: { [Op.eq]: parseFloat(value) } };
  //           } else if (field === "transaction.amount" && operator === "<=") {
  //             return { amount: { [Op.lte]: parseFloat(value) } };
  //           } else if (field === "transaction.amount" && operator === ">=") {
  //             return { amount: { [Op.gte]: parseFloat(value) } };
  //           }
  //         }
  //       })
  //       .filter(Boolean);

  //     if (conditions.length > 0) {
  //       filters[Op.and] = conditions;
  //     } else {
  //       throw new Error("Invalid query format");
  //     }
  //   }

  //   const offset = (page - 1) * size;

  //   const { count, rows } = await Transaction.findAndCountAll({
  //     where: filters,
  //     limit: size,
  //     offset,
  //     order: [order],
  //     include: [
  //       {
  //         model: Category,
  //         as: "category",
  //         attributes: ["id", "name", "parentId"], // Make sure parentId is included
  //         include: [
  //           {
  //             model: Category,
  //             as: "parent", // Include the parent category (to match with parentId)
  //             attributes: ["id", "name"],
  //           },
  //         ],
  //       },
  //     ],
  //   });

  //   return {
  //     transactions: rows,
  //     totalItems: count,
  //     totalPages: Math.ceil(count / size),
  //     currentPage: page,
  //   };
  // }

  // static async getTransactions({
  //   query,
  //   page,
  //   size,
  //   status,
  //   order,
  // }: {
  //   query?: string;
  //   page: number;
  //   size: number;
  //   status?: string;
  //   order: [string, "ASC" | "DESC"];
  // }) {
  //   const filters: any = {};

  //   if (status) {
  //     filters.status = status;
  //   }

  //   if (query) {
  //     const conditions = query
  //       .split(" AND ")
  //       .map((condition: string) => {
  //         const regex = /(\w+\.\w+)\s*(LIKE|<=|>=|=)\s*'?([^']+)'?/;
  //         const match = condition.match(regex);

  //         if (match) {
  //           const field = match[1];
  //           const operator = match[2];
  //           const value = match[3];

  //           // Handle 'category.name LIKE' for both categories and subcategories
  //           if (field === "category.name" && operator === "LIKE") {
  //             return {
  //               [Op.or]: [
  //                 { "$category.name$": { [Op.like]: `%${value}%` } }, // Parent category name match
  //                 // { "$category.subcategories.name$": { [Op.like]: `%${value}%` } }, // Subcategory name match
  //               ],
  //             };
  //           }

  //           // Other query conditions (e.g., transaction.title, transaction.amount)
  //           else if (field === "transaction.title" && operator === "LIKE") {
  //             return { title: { [Op.like]: `%${value}%` } };
  //           } else if (field === "transaction.amount" && operator === "=") {
  //             return { amount: { [Op.eq]: parseFloat(value) } };
  //           } else if (field === "transaction.amount" && operator === "<=") {
  //             return { amount: { [Op.lte]: parseFloat(value) } };
  //           } else if (field === "transaction.amount" && operator === ">=") {
  //             return { amount: { [Op.gte]: parseFloat(value) } };
  //           }
  //         }
  //       })
  //       .filter(Boolean);

  //     if (conditions.length > 0) {
  //       filters[Op.and] = conditions;
  //     } else {
  //       throw new Error("Invalid query format");
  //     }
  //   }

  //   const offset = (page - 1) * size;

  //   const { count, rows } = await Transaction.findAndCountAll({
  //     where: filters,
  //     limit: size,
  //     offset,
  //     order: [order],
  //     include: [
  //       {
  //         model: Category,
  //         as: "category", // The category for the transaction
  //         attributes: ["name", "parentId"],
  //         include: [
  //           {
  //             model: Category,
  //             as: "subcategories", // Subcategories of the category
  //             attributes: ["name", "parentId"],
  //             include: [
  //               {
  //                 model: Category,
  //                 as: "parent", // The parent of each subcategory
  //                 attributes: ["name"],
  //               },
  //             ],
  //           },
  //         ],
  //       },
  //     ],
  //   });

  //   return {
  //     transactions: rows,
  //     totalItems: count,
  //     totalPages: Math.ceil(count / size),
  //     currentPage: page,
  //   };
  // }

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

      const [updatedCount] = await Transaction.update(updatedData, {
        where: { id: transactionId },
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

        await TransactionService.upsertTransactionTag(transactionId, tagData);
      }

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
