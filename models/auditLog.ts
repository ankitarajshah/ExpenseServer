import { Model, DataTypes, Optional } from "sequelize";
import sequelize from "../config/sequelize";

interface AuditLogAttributes {
  id: string;
  actorUserId?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt?: Date;
}

interface AuditLogCreationAttributes
  extends Optional<
    AuditLogAttributes,
    | "id"
    | "actorUserId"
    | "targetType"
    | "targetId"
    | "metadata"
    | "ipAddress"
    | "userAgent"
    | "createdAt"
  > {}

class AuditLog
  extends Model<AuditLogAttributes, AuditLogCreationAttributes>
  implements AuditLogAttributes
{
  public id!: string;
  public actorUserId?: string | null;
  public action!: string;
  public targetType?: string | null;
  public targetId?: string | null;
  public metadata?: Record<string, unknown> | null;
  public ipAddress?: string | null;
  public userAgent?: string | null;
  public readonly createdAt!: Date;

  static associate(models: any) {
    AuditLog.belongsTo(models.User, {
      foreignKey: "actorUserId",
      as: "actor",
    });
  }
}

const initAuditLogModel = (sequelizeInstance: typeof sequelize) => {
  AuditLog.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      actorUserId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: "Users",
          key: "id",
        },
      },
      action: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      targetType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      targetId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      metadata: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      ipAddress: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      userAgent: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      sequelize: sequelizeInstance,
      modelName: "AuditLog",
      tableName: "AuditLogs",
      // Append-only — a log entry is never modified after creation, so
      // there's no `updatedAt` to track.
      timestamps: true,
      updatedAt: false,
    }
  );
};

export { AuditLog, initAuditLogModel, AuditLogAttributes, AuditLogCreationAttributes };
