import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

// Define attributes for the TransactionTag model
interface TransactionTagAttributes {
  id: string; // UUID for the primary key
  transactionId: string; // UUID for transaction reference
  tagId: string; // UUID for tag reference
}

// Define the creation attributes
interface TransactionTagCreationAttributes
  extends Optional<TransactionTagAttributes, "id"> {}

// Define the TransactionTag model
class TransactionTag
  extends Model<TransactionTagAttributes, TransactionTagCreationAttributes>
  implements TransactionTagAttributes
{
  public id!: string; // UUID for primary key
  public transactionId!: string; // UUID
  public tagId!: string; // UUID

  // Associate the models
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

// Initialize the TransactionTag model
TransactionTag.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4, // Automatically generate UUIDs
      primaryKey: true,
      allowNull: false,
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
    sequelize,
    modelName: "TransactionTag",
    tableName: "TransactionTags",
    timestamps: false, // Typically, join tables do not require timestamps
  }
);

export default TransactionTag;
