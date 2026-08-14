import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

interface TransactionTagAttributes {
  id: string;
  transactionId: string;
  tagId: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface TransactionTagCreationAttributes
  extends Optional<
    TransactionTagAttributes,
    "id" | "createdAt" | "updatedAt"
  > {}

class TransactionTag
  extends Model<TransactionTagAttributes, TransactionTagCreationAttributes>
  implements TransactionTagAttributes
{
  public id!: string;
  public transactionId!: string;
  public tagId!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
  static associate(models: any) {
    TransactionTag.belongsTo(models.Transaction, {
      foreignKey: "transactionId",
      as: "transaction",
    });
    TransactionTag.belongsTo(models.Tag, {
      foreignKey: "tagId",
      as: "tag",
    });
  }
}

const initTransactionTagModel = (sequelizeInstance: typeof sequelize) => {
  TransactionTag.init(
    {
      id: {
        type: DataTypes.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      transactionId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Transactions",
          key: "id",
        },
      },
      tagId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Tags",
          key: "id",
        },
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "TransactionTag",
      tableName: "TransactionTags",
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ["transactionId", "tagId"],
        },
      ],
    }
  );
};

export {
  TransactionTag,
  TransactionTagCreationAttributes,
  initTransactionTagModel,
};
