import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize"; // Adjust the path as needed

// Define attributes for the Tag model
interface TagAttributes {
  id: string; // UUID for the tag
  title: string; // title of the tag
  createdAt?: Date; // Optional, auto-generated timestamp
  updatedAt?: Date; // Optional, auto-generated timestamp
}

// Define the creation attributes (for when creating a new tag)
interface TagCreationAttributes
  extends Optional<TagAttributes, "id" | "createdAt" | "updatedAt"> {}

// Define the Tag model
export class Tag
  extends Model<TagAttributes, TagCreationAttributes>
  implements TagAttributes
{
  public id!: string; // UUID for the tag
  public title!: string; // title of the tag
  public readonly createdAt!: Date; // Automatically set by Sequelize
  public readonly updatedAt!: Date; // Automatically set by Sequelize

  static associate(models: any) {
    // Many-to-many relationship with Transaction through TransactionTag
    Tag.belongsToMany(models.Transaction, {
      through: "TransactionTag", // The join table
      as: "transactions", // Alias for the related transactions
      foreignKey: "tagId", // Foreign key in the join table
    });
  }
}

// Initialize the Tag model
export const initTagModel = (sequelizeInstance: any) => {
  Tag.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true, // Primary key for Tag
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true, // Ensure tag titles are unique
      },
    },
    {
      sequelize: sequelizeInstance, // Pass the sequelize instance here
      modelName: "Tag", // Model name
      tableName: "Tags", // Explicit table name
      timestamps: true, // Enable timestamps (createdAt, updatedAt)
    }
  );
};

export { TagAttributes, TagCreationAttributes }; // Export interfaces for type usage
