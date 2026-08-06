import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

export type SystemSettingValue = boolean | number | string;

interface SystemSettingAttributes {
  key: string;
  value: SystemSettingValue;
  description?: string | null;
  updatedByUserId?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

interface SystemSettingCreationAttributes
  extends Optional<
    SystemSettingAttributes,
    "description" | "updatedByUserId" | "createdAt" | "updatedAt"
  > {}

class SystemSetting
  extends Model<SystemSettingAttributes, SystemSettingCreationAttributes>
  implements SystemSettingAttributes
{
  public key!: string;
  public value!: SystemSettingValue;
  public description?: string | null;
  public updatedByUserId?: string | null;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  static associate(models: any) {
    SystemSetting.belongsTo(models.User, {
      foreignKey: "updatedByUserId",
      as: "updatedBy",
    });
  }
}

const initSystemSettingModel = (sequelizeInstance: typeof sequelize) => {
  SystemSetting.init(
    {
      key: {
        type: DataTypes.STRING,
        primaryKey: true,
        allowNull: false,
      },
      value: {
        type: DataTypes.JSON,
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      updatedByUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Users",
          key: "id",
        },
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "SystemSetting",
      tableName: "SystemSettings",
      timestamps: true,
    }
  );
};

export {
  SystemSetting,
  initSystemSettingModel,
  SystemSettingAttributes,
  SystemSettingCreationAttributes,
};
