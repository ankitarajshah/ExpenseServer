import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

interface TagAttributes {
  id: string;
  title: string;
  userId: string;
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
  public userId!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    Tag.belongsToMany(models.Transaction, {
      through: "TransactionTag",
      as: "transactions",
      foreignKey: "tagId",
    });
    Tag.belongsTo(models.User, {
      foreignKey: "userId",
      as: "user",
    });
  }
}

export const initTagModel = (sequelizeInstance: typeof sequelize) => {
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
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Users",
          key: "id",
        },
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "Tag",
      tableName: "Tags",
      timestamps: true,
      // Matches the composite unique index added in
      // migrations/20260805000003-add-user-id-to-existing-tables.js — tag
      // titles are unique per user, not globally.
      indexes: [
        {
          unique: true,
          fields: ["userId", "title"],
          name: "tags_user_id_title_unique",
        },
      ],
    }
  );
};

export { TagAttributes, TagCreationAttributes };
