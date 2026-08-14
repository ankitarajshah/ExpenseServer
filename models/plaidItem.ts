import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

export type PlaidItemStatus = "active" | "error";

interface PlaidItemAttributes {
  id: string;
  userId: string;
  plaidItemId: string;
  accessTokenEncrypted: string;
  institutionId: string | null;
  institutionName: string | null;
  status: PlaidItemStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

interface PlaidItemCreationAttributes
  extends Optional<
    PlaidItemAttributes,
    "id" | "institutionId" | "institutionName" | "status" | "createdAt" | "updatedAt"
  > {}

class PlaidItem
  extends Model<PlaidItemAttributes, PlaidItemCreationAttributes>
  implements PlaidItemAttributes
{
  public id!: string;
  public userId!: string;
  public plaidItemId!: string;
  public accessTokenEncrypted!: string;
  public institutionId!: string | null;
  public institutionName!: string | null;
  public status!: PlaidItemStatus;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    PlaidItem.belongsTo(models.User, {
      foreignKey: "userId",
      as: "user",
    });
    PlaidItem.hasMany(models.PlaidTransaction, {
      foreignKey: "plaidItemId",
      as: "transactions",
    });
  }
}

const initPlaidItemModel = (sequelizeInstance: typeof sequelize) => {
  PlaidItem.init(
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
      plaidItemId: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      accessTokenEncrypted: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      institutionId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      institutionName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM("active", "error"),
        allowNull: false,
        defaultValue: "active",
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "PlaidItem",
      tableName: "PlaidItems",
      timestamps: true,
    }
  );
};

export { PlaidItem, initPlaidItemModel, PlaidItemAttributes, PlaidItemCreationAttributes };
