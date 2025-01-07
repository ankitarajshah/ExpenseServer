// Person.ts
import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

interface PersonAttributes {
  id: string;
  name: string;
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
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    Person.hasMany(models.Transaction, {
      foreignKey: "personId",
      as: "transactions",
    });
  }
}

export const initPersonModel = (sequelizeInstance: any) => {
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
