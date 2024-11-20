// transactiontag.ts
import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize"; // Adjust the path based on your project structure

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
        type: DataTypes.UUID, // Use UUID type
        allowNull: false,
        primaryKey: true, // Set this as the primary key
        defaultValue: DataTypes.UUIDV4, // Automatically generate UUID
      },
      transactionId: {
        type: DataTypes.UUID, // Use UUID type
        allowNull: false,
        references: {
          model: "Transactions", // Ensure this matches the migration/model name
          key: "id",
        },
      },
      tagId: {
        type: DataTypes.UUID, // Use UUID type
        allowNull: false,
        references: {
          model: "Tags", // Ensure this matches the migration/model name
          key: "id",
        },
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "TransactionTag",
      tableName: "TransactionTags", // Explicitly define the table name
      timestamps: true, // Enable timestamps to track creation and updates
      indexes: [
        {
          unique: true,
          fields: ["transactionId", "tagId"], // Ensure a tag is unique per transaction
        },
      ],
    }
  );
};

export {
  TransactionTag,
  TransactionTagCreationAttributes,
  initTransactionTagModel,
}; // Export the init function
