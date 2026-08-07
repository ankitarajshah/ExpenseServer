import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

interface GoalAttributes {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  targetDate?: Date | null;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

interface GoalCreationAttributes
  extends Optional<
    GoalAttributes,
    "id" | "targetDate" | "isActive" | "createdAt" | "updatedAt"
  > {}

class Goal
  extends Model<GoalAttributes, GoalCreationAttributes>
  implements GoalAttributes
{
  public id!: string;
  public userId!: string;
  public name!: string;
  public targetAmount!: number;
  public targetDate?: Date | null;
  public isActive!: boolean;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    Goal.belongsTo(models.User, {
      foreignKey: "userId",
      as: "user",
    });
  }
}

const initGoalModel = (sequelizeInstance: typeof sequelize) => {
  Goal.init(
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
      targetAmount: {
        type: DataTypes.FLOAT,
        allowNull: false,
      },
      targetDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "Goal",
      tableName: "Goals",
      timestamps: true,
    }
  );
};

export { Goal, initGoalModel, GoalAttributes, GoalCreationAttributes };
