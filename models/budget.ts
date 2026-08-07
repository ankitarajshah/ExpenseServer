import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

export type BudgetPeriod = "weekly" | "monthly" | "yearly";

interface BudgetAttributes {
  id: string;
  userId: string;
  name: string;
  amount: number;
  period: BudgetPeriod;
  categoryId?: string | null;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

interface BudgetCreationAttributes
  extends Optional<
    BudgetAttributes,
    "id" | "categoryId" | "isActive" | "createdAt" | "updatedAt"
  > {}

class Budget
  extends Model<BudgetAttributes, BudgetCreationAttributes>
  implements BudgetAttributes
{
  public id!: string;
  public userId!: string;
  public name!: string;
  public amount!: number;
  public period!: BudgetPeriod;
  public categoryId?: string | null;
  public isActive!: boolean;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    Budget.belongsTo(models.User, {
      foreignKey: "userId",
      as: "user",
    });
    Budget.belongsTo(models.Category, {
      foreignKey: "categoryId",
      as: "category",
    });
  }
}

const initBudgetModel = (sequelizeInstance: typeof sequelize) => {
  Budget.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Users",
          key: "id",
        },
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      amount: {
        type: DataTypes.FLOAT,
        allowNull: false,
      },
      period: {
        type: DataTypes.ENUM("weekly", "monthly", "yearly"),
        allowNull: false,
      },
      categoryId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Categories",
          key: "id",
        },
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "Budget",
      tableName: "Budgets",
      timestamps: true,
    }
  );
};

export { Budget, initBudgetModel, BudgetAttributes, BudgetCreationAttributes };
