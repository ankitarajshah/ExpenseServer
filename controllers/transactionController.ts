import { Request, Response } from "express";
import { TransactionService } from "../services/transactionService";
import { CategoryService } from "../services/categoryService";
import { PersonService } from "../services/personService";
import { Category, Transaction } from "../models";
import { Op, Sequelize } from "sequelize";
interface CreateTransactionData {
  title: string;
  date: string;
  amount?: number | null;
  categoryId?: string | null;
  personId?: string | null;
  transactionType?: string | null;
  tags?: string[];
  accountId?: string;
  status: "completed" | "pending" | "later";
}

interface UpdateTransactionData {
  title: string;
  date: string;
  amount: number | null;
  categoryId: string | null;
  personId: string | null;
  transactionType: string | null;
  tags: any;
  accountId: string;
  status: "completed" | "pending" | "later";
}
interface Filter {
  field: string;
  operator: string;
  value: string | number;
}
export class TransactionController {
  static async createTransaction(req: Request, res: Response) {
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
    }: CreateTransactionData = req.body;

    try {
      if (!title || !date) {
        return res.status(400).json({
          success: false,
          message: "Title, date are required",
        });
      }
      if (isNaN(new Date(date).getTime())) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid date format" });
      }

      const account = accountId
        ? Array.isArray(accountId)
          ? accountId.filter((id) => id !== undefined)
          : [accountId]
        : [];

      const tagsArray = Array.isArray(tags) ? tags : tags ? [tags] : [];
      const transactionCategoryId = Array.isArray(categoryId)
        ? categoryId.filter((id) => id !== undefined && id !== null)
        : categoryId
        ? [categoryId]
        : [];

      const transaction = await TransactionService.createTransaction({
        title,
        amount,
        status: "pending",
        date,
        transactionType,
        categoryId:
          transactionCategoryId.length > 0
            ? transactionCategoryId[0]
            : undefined,
        personId,
        tags: tagsArray,
        accountId,
      });
      return res.status(201).json({ success: true, transaction });
    } catch (error) {
      console.error("Error creating transaction:", error);
      return res
        .status(500)
        .json({ success: false, message: "Error creating transaction" });
    }
  }
  static async getTransactions(req: Request, res: Response) {
    try {
      const order = (req.query.order as [string, "ASC" | "DESC"]) || [
        "date",
        "DESC",
      ];
      const pageAsNumber = Number.parseInt(req.query.page as string);
      const sizeAsNumber = Number.parseInt(req.query.size as string);
      const query = req.query.query as string | undefined;

      const page =
        !Number.isNaN(pageAsNumber) && pageAsNumber > 0 ? pageAsNumber : 1;
      const size =
        !Number.isNaN(sizeAsNumber) && sizeAsNumber > 0 ? sizeAsNumber : 10;

      const result = await TransactionService.getTransactions({
        order,
        page,
        size,
        query,
      });

      return res.status(200).json({
        success: true,
        result, // Result will contain transactions for each status
      });
    } catch (error) {
      console.error("Error retrieving transactions:", error);
      return res
        .status(500)
        .json({ success: false, message: "Error retrieving transactions" });
    }
  }

  // static async getTransactions(req: Request, res: Response) {
  //   try {
  //     const order = (req.query.order as [string, "ASC" | "DESC"]) || [
  //       "date",
  //       "DESC",
  //     ];
  //     const pageAsNumber = Number.parseInt(req.query.page as string);
  //     const sizeAsNumber = Number.parseInt(req.query.size as string);
  //     const status = req.query.status as string | undefined;
  //     const query = req.query.query as string | undefined;

  //     const page =
  //       !Number.isNaN(pageAsNumber) && pageAsNumber > 0 ? pageAsNumber : 1;
  //     const size =
  //       !Number.isNaN(sizeAsNumber) && sizeAsNumber > 0 ? sizeAsNumber : 3;

  //     const { transactions, totalItems, totalPages, currentPage } =
  //       await TransactionService.getTransactions({
  //         order,
  //         page,
  //         size,
  //         status,
  //         query,
  //       });
  //     return res.status(200).json({
  //       success: true,
  //       transactions,
  //       totalItems,
  //       totalPages,
  //       currentPage: page,
  //     });
  //   } catch (error) {
  //     console.error("Error retrieving transactions:", error);
  //     return res
  //       .status(500)
  //       .json({ success: false, message: "Error retrieving transactions" });
  //   }
  // }

  static async getTransactionById(req: Request, res: Response) {
    const transactionId = req.params.id;

    try {
      const transaction = await TransactionService.getTransactionById(
        transactionId
      );
      if (!transaction) {
        return res
          .status(404)
          .json({ success: false, message: "Transaction not found" });
      }
      return res.status(200).json({ success: true, transaction });
    } catch (error) {
      console.error("Error retrieving transaction:", error);
      return res
        .status(500)
        .json({ success: false, message: "Error retrieving transaction" });
    }
  }

  static async updateTransaction(req: Request, res: Response) {
    const transactionId = req.params.id;
    const {
      title,
      amount,
      categoryId,
      date,
      transactionType,
      tags,
      accountId,
      personId,
      status,
    }: UpdateTransactionData = req.body;

    try {
      const existingTransaction = await TransactionService.getTransactionById(
        transactionId
      );
      if (!existingTransaction) {
        return res
          .status(404)
          .json({ success: false, message: "Transaction not found" });
      }

      const updatedTransactionData: any = {
        title: title ?? existingTransaction.title,
        amount: amount ?? existingTransaction.amount,
        date: new Date(date) ?? existingTransaction.date,
        transactionType: transactionType ?? existingTransaction.transactionType,
        status: status ?? existingTransaction.status,
        accountId: accountId ?? existingTransaction.accountId,
        tags,
      };
      if (status === "later") {
        updatedTransactionData.status = "later";
      }
      if (personId) {
        const personExists = await PersonService.getPersonById(personId);
        if (!personExists) {
          return res
            .status(400)
            .json({ success: false, message: "Invalid person ID" });
        }
        updatedTransactionData.personId = personId;
      }

      if (categoryId) {
        const categoryExists = await CategoryService.getCategoryById(
          categoryId
        );
        if (!categoryExists) {
          return res
            .status(400)
            .json({ success: false, message: "Category not found" });
        }
        updatedTransactionData.categoryId = categoryId;
      }

      const updateResult = await TransactionService.updateTransaction(
        transactionId,
        updatedTransactionData
      );
      if (updateResult === 0) {
        return res
          .status(400)
          .json({ success: false, message: "Failed to update transaction" });
      }
      function processTags(
        tags: { label: string; value: string; id?: string }[]
      ) {
        return tags.map((tag) => {
          if (tag.value) {
            return { id: tag.value };
          } else {
            return { title: tag.label };
          }
        });
      }

      if (tags) {
        const tagData = processTags(tags);

        try {
          await TransactionService.upsertTransactionTag(transactionId, tagData);
        } catch (error) {
          console.error("Error updating transaction:", error);
          return res
            .status(500)
            .json({ success: false, message: "Failed to update tags" });
        }
      }

      const updatedTransaction = await TransactionService.getTransactionById(
        transactionId
      );

      return res
        .status(200)
        .json({ success: true, transaction: updatedTransaction });
    } catch (error) {
      console.error("Error updating transaction:", error);
      return res
        .status(500)
        .json({ success: false, message: "Internal server error" });
    }
  }

  static async deleteTransaction(req: Request, res: Response) {
    const transactionId = req.params.id;
    try {
      const { success } = await TransactionService.deleteTransaction(
        transactionId
      );
      if (!success) {
        return res
          .status(404)
          .json({ success: false, message: "Transaction not found" });
      }
      return res
        .status(200)
        .json({ success: true, message: "Transaction deleted successfully" });
    } catch (error) {
      console.error("Error deleting transaction:", error);
      return res
        .status(500)
        .json({ success: false, message: "Error deleting transaction" });
    }
  }

  static async bulkInsertTransactions(req: Request, res: Response) {
    try {
      const { transactions } = req.body;

      if (!Array.isArray(transactions) || transactions.length === 0) {
        return res.status(400).json({ message: "No transactions provided" });
      }

      const validTransactions = transactions
        .map((transaction: any) => {
          if (!transaction.title || !transaction.date) {
            return null;
          }

          const amount = transaction.amount !== null ? transaction.amount : 0;

          return {
            ...transaction,
            amount,
          };
        })
        .filter((transaction) => transaction !== null);

      if (validTransactions.length === 0) {
        return res
          .status(400)
          .json({ message: "No valid transactions found." });
      }

      const createdTransactions = await Transaction.bulkCreate(
        validTransactions
      );
      return res.status(201).json({
        message: "Transactions inserted successfully",
        data: createdTransactions,
      });
    } catch (error) {
      console.error("Bulk insert error:", error);
      return res.status(500).json({
        message: "Failed to insert transactions.",
      });
    }
  }

  // static async getSearchTransactions(req: Request, res: Response) {
  //   try {
  //     const { query, page = 1, limit = 10, status } = req.body;

  //     const pageNumber = Math.max(parseInt(page), 1);
  //     const pageLimit = Math.max(parseInt(limit), 1);

  //     const filters: any = {};

  //     if (status) {
  //       filters.status = status;
  //     }

  //     if (query) {
  //       const conditions = query
  //         .split(" AND ")
  //         .map((condition: string) => {
  //           const regex = /(\w+\.\w+)\s*(LIKE|<=|>=|=)\s*'?([^']+)'?/;
  //           const match = condition.match(regex);

  //           if (match) {
  //             const field = match[1];
  //             const operator = match[2];
  //             const value = match[3];

  //             if (field === "transaction.title" && operator === "LIKE") {
  //               return { title: { [Op.like]: `%${value}%` } };
  //             } else if (field === "category.name" && operator === "LIKE") {
  //               return { "$category.name$": { [Op.like]: `%${value}%` } };
  //             } else if (field === "transaction.amount" && operator === "=") {
  //               return { amount: { [Op.eq]: parseFloat(value) } };
  //             } else if (field === "transaction.amount" && operator === "<=") {
  //               return { amount: { [Op.lte]: parseFloat(value) } };
  //             } else if (field === "transaction.amount" && operator === ">=") {
  //               return { amount: { [Op.gte]: parseFloat(value) } };
  //             }
  //           }
  //         })
  //         .filter(Boolean);

  //       if (conditions.length === 0) {
  //         return res.status(400).json({ message: "Invalid query format." });
  //       }

  //       filters[Op.and] = conditions;
  //     }

  //     const { count, rows } = await Transaction.findAndCountAll({
  //       where: filters,
  //       limit: pageLimit,
  //       offset: (pageNumber - 1) * pageLimit,
  //       include: [
  //         {
  //           model: Category,
  //           as: "category",
  //           attributes: ["name"],
  //         },
  //       ],
  //     });

  //     const totalPages = Math.ceil(count / pageLimit);

  //     return res.status(200).json({
  //       success: true,
  //       data: rows,
  //       totalItems: count,
  //       totalPages,
  //       currentPage: pageNumber,
  //     });
  //   } catch (error) {
  //     console.error("Error in getSearchTransactions:", error);
  //     return res.status(500).json({
  //       message: "Failed to fetch transactions due to an internal error.",
  //     });
  //   }
  // }
}
