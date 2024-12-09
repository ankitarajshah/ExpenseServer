import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize"; // Adjust the path as necessary

// Define attributes for the TransactionTag model
interface TransactionTagAttributes {
  id: string; // UUID for the unique identifier
  transactionId: string; // UUID for the transaction
  tagId: string; // UUID for the tag
  createdAt?: Date; // Optional, auto-generated timestamp
  updatedAt?: Date; // Optional, auto-generated timestamp
}

// Define the creation attributes
interface TransactionTagCreationAttributes
  extends Optional<
    TransactionTagAttributes,
    "id" | "createdAt" | "updatedAt"
  > {}

// Define the TransactionTag model
class TransactionTag
  extends Model<TransactionTagAttributes, TransactionTagCreationAttributes>
  implements TransactionTagAttributes
{
  public id!: string; // UUID
  public transactionId!: string; // UUID
  public tagId!: string; // UUID
  public readonly createdAt!: Date; // Automatically set by Sequelize
  public readonly updatedAt!: Date; // Automatically set by Sequelize

  // Associate the models
  static associate(models: any) {
    // Each TransactionTag belongs to one Transaction and one Tag
    TransactionTag.belongsTo(models.Transaction, {
      foreignKey: "transactionId",
      as: "transaction", // Alias for better readability
    });
    TransactionTag.belongsTo(models.Tag, {
      foreignKey: "tagId",
      as: "tag", // Alias for better readability
    });
  }
}

// Initialize the TransactionTag model
const initTransactionTagModel = (sequelizeInstance: any) => {
  TransactionTag.init(
    {
      id: {
        type: DataTypes.UUID, // UUID type
        allowNull: false,
        primaryKey: true, // Primary key
        defaultValue: DataTypes.UUIDV4, // Automatically generate UUID
      },
      transactionId: {
        type: DataTypes.UUID, // UUID type for transactionId
        allowNull: false,
        references: {
          model: "Transactions", // References the Transactions table
          key: "id",
        },
      },
      tagId: {
        type: DataTypes.UUID, // UUID type for tagId
        allowNull: false,
        references: {
          model: "Tags", // References the Tags table
          key: "id",
        },
      },
    },
    {
      sequelize: sequelizeInstance, // Pass the sequelize instance
      modelName: "TransactionTag", // Model name
      tableName: "TransactionTags", // Table name
      timestamps: true, // Enable timestamps for createdAt/updatedAt
      indexes: [
        {
          unique: true,
          fields: ["transactionId", "tagId"], // Unique constraint on transactionId and tagId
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
