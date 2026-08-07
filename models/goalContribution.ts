import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

interface GoalContributionAttributes {
  id: string;
  goalId: string;
  userId: string;
  amount: number;
  date: Date;
  note?: string | null;
  createdAt?: Date;
}

interface GoalContributionCreationAttributes
  extends Optional<GoalContributionAttributes, "id" | "date" | "note" | "createdAt"> {}

class GoalContribution
  extends Model<GoalContributionAttributes, GoalContributionCreationAttributes>
  implements GoalContributionAttributes
{
  public id!: string;
  public goalId!: string;
  public userId!: string;
  public amount!: number;
  public date!: Date;
  public note?: string | null;
  public readonly createdAt!: Date;

  static associate(models: any) {
    GoalContribution.belongsTo(models.Goal, {
      foreignKey: "goalId",
      as: "goal",
    });
    GoalContribution.belongsTo(models.User, {
      foreignKey: "userId",
      as: "user",
    });
  }
}

const initGoalContributionModel = (sequelizeInstance: typeof sequelize) => {
  GoalContribution.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      goalId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Goals",
          key: "id",
        },
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Users",
          key: "id",
        },
      },
      amount: {
        type: DataTypes.FLOAT,
        allowNull: false,
      },
      date: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      note: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "GoalContribution",
      tableName: "GoalContributions",
      // Immutable records — create + delete only, no update endpoint — same
      // append-only spirit as AuditLog, so there's no updatedAt to track.
      timestamps: true,
      updatedAt: false,
    }
  );
};

export {
  GoalContribution,
  initGoalContributionModel,
  GoalContributionAttributes,
  GoalContributionCreationAttributes,
};
