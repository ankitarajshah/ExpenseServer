import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

interface TagAttributes {
  id: string;
  title: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface TagCreationAttributes
  extends Optional<TagAttributes, "id" | "createdAt" | "updatedAt"> {}

export class Tag
  extends Model<TagAttributes, TagCreationAttributes>
  implements TagAttributes
{
  public id!: string;
  public title!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    Tag.belongsToMany(models.Transaction, {
      through: "TransactionTag",
      as: "transactions",
      foreignKey: "tagId",
    });
  }
}

export const initTagModel = (sequelizeInstance: any) => {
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
        unique: true,
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "Tag",
      tableName: "Tags",
      timestamps: true,
    }
  );
};

export { TagAttributes, TagCreationAttributes };
