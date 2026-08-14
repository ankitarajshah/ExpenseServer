
import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

interface PersonAttributes {
  id: string;
  name: string;
  userId: string;
  createdAt?: Date;
  updatedAt?: Date;
}

interface PersonCreationAttributes
  extends Optional<PersonAttributes, "id" | "createdAt" | "updatedAt"> {}

export class Person
  extends Model<PersonAttributes, PersonCreationAttributes>
  implements PersonAttributes
{
  public id!: string;
  public name!: string;
  public userId!: string;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    Person.hasMany(models.Transaction, {
      foreignKey: "personId",
      as: "transactions",
    });
    Person.belongsTo(models.User, {
      foreignKey: "userId",
      as: "user",
    });
  }
}

export const initPersonModel = (sequelizeInstance: typeof sequelize) => {
  Person.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      name: {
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
      modelName: "Person",
      tableName: "Person",
      timestamps: true,
    }
  );
};

export { PersonCreationAttributes };
