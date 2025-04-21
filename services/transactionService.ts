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
  //   console.log({ status });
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
  //             return { "$category.id$": { [Op.eq]: value } };
  //           } else if (field === "category.parentId" && operator === "=") {
  //             return { "$category.parentId$": { [Op.eq]: value } };
  //           } else if (field === "transaction.amount") {
  //             if (operator === "=")
  //               return { amount: { [Op.eq]: parseFloat(value) } };
  //             if (operator === "<=")
  //               return { amount: { [Op.lte]: parseFloat(value) } };
  //             if (operator === ">=")
  //               return { amount: { [Op.gte]: parseFloat(value) } };
  //           }
  //         }
  //       })
  //       .filter(Boolean);

  //     if (conditions.length > 0) {
  //       filters[Op.and] = conditions;
  //     } else {
  //       console.warn("Invalid query format, returning empty results.");
  //       return { pending: [], completed: [], later: [] };
  //     }
  //   }

  //   const offset = (page - 1) * size;

  //   const statusesToFetch = status
  //     ? [status]
  //     : ["pending", "completed", "later"];
  //   const statusResults: { [key: string]: any } = {};

  //   await Promise.all(
  //     statusesToFetch.map(async (statusItem) => {
  //       const result = await Transaction.findAndCountAll({
  //         where: { ...filters, status: statusItem },
  //         limit: size,
  //         offset,
  //         order: [order],
  //         include: [
  //           {
  //             model: Category,
  //             as: "category",
  //             attributes: ["id", "name", "parentId"],
  //             include: [
  //               { model: Category, as: "parent", attributes: ["id", "name"] },
  //             ],
  //           },
  //           { model: Account, as: "account", attributes: ["id", "name"] },
  //           { model: Person, as: "person", attributes: ["id", "name"] },
  //         ],
  //       });

  //       statusResults[statusItem] = {
  //         transactions: result.rows.map((transaction) =>
  //           transaction.get({ plain: true })
  //         ),
  //         totalItems: result.count,
  //         totalPages: Math.ceil(result.count / size),
  //         currentPage: page,
  //         limit: size,
  //       };
  //     })
  //   );

  //   return statusResults;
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
  //             return { "$category.id$": { [Op.eq]: value } };
  //           } else if (field === "category.parentId" && operator === "=") {
  //             return { "$category.parentId$": { [Op.eq]: value } };
  //           } else if (field === "transaction.amount") {
  //             if (operator === "=") return { amount: { [Op.eq]: parseFloat(value) } };
  //             if (operator === "<=") return { amount: { [Op.lte]: parseFloat(value) } };
  //             if (operator === ">=") return { amount: { [Op.gte]: parseFloat(value) } };
  //           }
  //         }
  //       })
  //       .filter(Boolean);

  //     if (conditions.length > 0) {
  //       filters[Op.and] = conditions;
  //     } else {
  //       console.warn("Invalid query format, returning empty results.");
  //       return status === "all"
  //         ? { transactions: [], totalItems: 0, totalPages: 0, currentPage: page, limit: size }
  //         : { [status || "unknown"]: [] };
  //     }
  //   }

  //   const offset = (page - 1) * size;

  //   // Multiple status fetch if "all", else single
  //   const isAll = !status || status === "all";
  //   const statusesToFetch = isAll ? ["pending", "completed", "later"] : [status];

  //   const results = await Promise.all(
  //     statusesToFetch.map(async (statusItem) => {
  //       const result = await Transaction.findAndCountAll({
  //         where: { ...filters, status: statusItem },
  //         limit: size,
  //         offset,
  //         order: [order],
  //         include: [
  //           {
  //             model: Category,
  //             as: "category",
  //             attributes: ["id", "name", "parentId"],
  //             include: [{ model: Category, as: "parent", attributes: ["id", "name"] }],
  //           },
  //           { model: Account, as: "account", attributes: ["id", "name"] },
  //           { model: Person, as: "person", attributes: ["id", "name"] },
  //         ],
  //       });

  //       return {
  //         status: statusItem,
  //         transactions: result.rows.map((transaction) => transaction.get({ plain: true })),
  //         count: result.count,
  //       };
  //     })
  //   );

  //   if (isAll) {
  //     // One unified query for all statuses
  //     const result = await Transaction.findAndCountAll({
  //       where: {
  //         ...filters,
  //         status: { [Op.in]: ["pending", "completed", "later"] },
  //       },
  //       limit: size,
  //       offset,
  //       order: [order],
  //       include: [
  //         {
  //           model: Category,
  //           as: "category",
  //           attributes: ["id", "name", "parentId"],
  //           include: [{ model: Category, as: "parent", attributes: ["id", "name"] }],
  //         },
  //         { model: Account, as: "account", attributes: ["id", "name"] },
  //         { model: Person, as: "person", attributes: ["id", "name"] },
  //       ],
  //     });

  //     return {
  //       transactions: result.rows.map((transaction) => transaction.get({ plain: true })),
  //       totalItems: result.count,
  //       totalPages: Math.ceil(result.count / size),
  //       currentPage: page,
  //       limit: size,
  //     };
  //   }
  //    else {
  //     const only = results[0];
  //     return {
  //       [only.status]: {
  //         transactions: only.transactions,
  //         totalItems: only.count,
  //         totalPages: Math.ceil(only.count / size),
  //         currentPage: page,
  //         limit: size,
  //       },
  //     };
  //   }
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
  //             return { "$category.id$": { [Op.eq]: value } };
  //           } else if (field === "category.parentId" && operator === "=") {
  //             return { "$category.parentId$": { [Op.eq]: value } };
  //           } else if (field === "transaction.amount") {
  //             if (operator === "=")
  //               return { amount: { [Op.eq]: parseFloat(value) } };
  //             if (operator === "<=")
  //               return { amount: { [Op.lte]: parseFloat(value) } };
  //             if (operator === ">=")
  //               return { amount: { [Op.gte]: parseFloat(value) } };
  //           }
  //         }
  //       })
  //       .filter(Boolean);

  //     if (conditions.length > 0) {
  //       filters[Op.and] = conditions;
  //     } else {
  //       console.warn("Invalid query format, returning empty results.");
  //       return status === "all"
  //         ? { transactions: [], totalItems: 0, totalPages: 0, currentPage: page, limit: size }
  //         : { [status || "unknown"]: [] };
  //     }
  //   }

  //   const offset = (page - 1) * size;
  //   const isAll = !status || status === "all";

  //   // ✅ Unified pagination for "all"
  //   if (isAll) {
  //     const result = await Transaction.findAndCountAll({
  //       where: {
  //         ...filters,
  //         status: { [Op.in]: ["pending", "completed", "later"] },
  //       },
  //       limit: size,
  //       offset,
  //       order: [order],
  //       include: [
  //         {
  //           model: Category,
  //           as: "category",
  //           attributes: ["id", "name", "parentId"],
  //           include: [{ model: Category, as: "parent", attributes: ["id", "name"] }],
  //         },
  //         { model: Account, as: "account", attributes: ["id", "name"] },
  //         { model: Person, as: "person", attributes: ["id", "name"] },
  //       ],
  //     });

  //     return {
  //       transactions: result.rows.map((transaction) => transaction.get({ plain: true })),
  //       totalItems: result.count,
  //       totalPages: Math.ceil(result.count / size),
  //       currentPage: page,
  //       limit: size,
  //     };
  //   }

  //   // ✅ Paginated fetch for specific status tab
  //   const result = await Transaction.findAndCountAll({
  //     where: { ...filters, status },
  //     limit: size,
  //     offset,
  //     order: [order],
  //     include: [
  //       {
  //         model: Category,
  //         as: "category",
  //         attributes: ["id", "name", "parentId"],
  //         include: [{ model: Category, as: "parent", attributes: ["id", "name"] }],
  //       },
  //       { model: Account, as: "account", attributes: ["id", "name"] },
  //       { model: Person, as: "person", attributes: ["id", "name"] },
  //     ],
  //   });

  //   return {
  //     [status]: {
  //       transactions: result.rows.map((transaction) => transaction.get({ plain: true })),
  //       totalItems: result.count,
  //       totalPages: Math.ceil(result.count / size),
  //       currentPage: page,
  //       limit: size,
  //     },
  //   };
  // }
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
        order: [order],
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
      order: [order],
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
