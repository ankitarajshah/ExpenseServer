import { Model, DataTypes, Optional } from 'sequelize';
import sequelize from '../config/sequelize'; // Adjust path as necessary

interface TagAttributes {
  id: string; // UUID
  title: string;
  createdAt?: Date; // Optional, auto-generated
  updatedAt?: Date; // Optional, auto-generated
}

interface TagCreationAttributes extends Optional<TagAttributes, 'id' | 'createdAt' | 'updatedAt'> {}

class Tag extends Model<TagAttributes, TagCreationAttributes> implements TagAttributes {
  public id!: string; // UUID
  public title!: string;
  public readonly createdAt!: Date; // Automatically set by Sequelize
  public readonly updatedAt!: Date; // Automatically set by Sequelize

  static associate(models: any) {
    // A Tag belongs to many Transactions (through TransactionTag)
    Tag.belongsToMany(models.Transaction, {
      through: "TransactionTag",
      foreignKey: "tagId",
      as: "transactions",
    });
  }
  
}

Tag.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: 'Tag',
    tableName: 'Tags',
    timestamps: true,
  }
);

export default Tag;
