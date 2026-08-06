import { User, Account, Category, Person, Tag, Transaction, RefreshToken } from "../models";
import { AppError } from "../utils/AppError";
import sequelize from "../config/sequelize";
import * as AuditLogService from "./auditLogService";

interface ActionMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

const SAFE_USER_ATTRIBUTES = [
  "id",
  "name",
  "email",
  "role",
  "isActive",
  "isEmailVerified",
  "createdAt",
];

// changeUserRole/setUserActive need the full model instance (to mutate and
// `.save()` it), but must never hand `passwordHash`/verification tokens
// back to the caller — same reasoning as authService's toSafeUser.
const toSafeUser = (user: User) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  isEmailVerified: user.isEmailVerified,
  createdAt: user.createdAt,
});

export const listUsers = async ({ page, limit }: { page: number; limit: number }) => {
  const offset = (page - 1) * limit;
  const result = await User.findAndCountAll({
    attributes: SAFE_USER_ATTRIBUTES,
    limit,
    offset,
    order: [["createdAt", "DESC"]],
  });

  return {
    users: result.rows,
    totalItems: result.count,
    totalPages: Math.ceil(result.count / limit),
    currentPage: page,
    limit,
  };
};

export const getUserById = async (id: string) => {
  const user = await User.findByPk(id, { attributes: SAFE_USER_ATTRIBUTES });
  if (!user) {
    return null;
  }

  const [accounts, categories, persons, tags, transactions] = await Promise.all([
    Account.count({ where: { userId: id } }),
    Category.count({ where: { userId: id } }),
    Person.count({ where: { userId: id } }),
    Tag.count({ where: { userId: id } }),
    Transaction.count({ where: { userId: id } }),
  ]);

  return {
    user,
    counts: { accounts, categories, persons, tags, transactions },
  };
};

export const changeUserRole = async (
  targetId: string,
  newRole: "user" | "admin",
  actorId: string,
  meta: ActionMeta
) => {
  // Blocking self-target isn't about distrust — it's so an admin can never
  // accidentally demote themselves (and, if they're the only admin, lock
  // the whole admin panel out) through this endpoint. A second admin can
  // always do it for them.
  if (targetId === actorId) {
    throw new AppError("You cannot change your own role.", 400);
  }

  // The mutation and its audit-log entry must commit together — without
  // this, a failure in the audit-log write alone would surface as a 500 on
  // a role change that had already durably committed, with no record of it
  // ever having happened.
  const user = await sequelize.transaction(async (transaction) => {
    const user = await User.findByPk(targetId, { transaction });
    if (!user) {
      throw new AppError("User not found.", 404);
    }

    const oldRole = user.role;
    user.role = newRole;
    await user.save({ transaction });

    await AuditLogService.record(
      {
        actorUserId: actorId,
        action: "user.role_changed",
        targetType: "User",
        targetId,
        metadata: { from: oldRole, to: newRole },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      transaction
    );

    return user;
  });

  return toSafeUser(user);
};

export const setUserActive = async (
  targetId: string,
  isActive: boolean,
  actorId: string,
  meta: ActionMeta
) => {
  if (targetId === actorId) {
    throw new AppError("You cannot change your own account status.", 400);
  }

  const user = await sequelize.transaction(async (transaction) => {
    const user = await User.findByPk(targetId, { transaction });
    if (!user) {
      throw new AppError("User not found.", 404);
    }

    user.isActive = isActive;
    await user.save({ transaction });

    if (!isActive) {
      // Deactivating without also killing existing sessions would let the
      // user keep working until their refresh token naturally expires (up
      // to 30 days with "remember me") — the whole point of deactivation is
      // to cut access off now.
      await RefreshToken.update(
        { revokedAt: new Date() },
        { where: { userId: targetId, revokedAt: null }, transaction }
      );
    }

    await AuditLogService.record(
      {
        actorUserId: actorId,
        action: isActive ? "user.reactivated" : "user.deactivated",
        targetType: "User",
        targetId,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      transaction
    );

    return user;
  });

  return toSafeUser(user);
};

export const revokeUserSessions = async (
  targetId: string,
  actorId: string,
  meta: ActionMeta
) => {
  if (targetId === actorId) {
    throw new AppError(
      "You cannot revoke your own sessions through this endpoint — use the self-service session list instead.",
      400
    );
  }

  const user = await sequelize.transaction(async (transaction) => {
    const user = await User.findByPk(targetId, { transaction });
    if (!user) {
      throw new AppError("User not found.", 404);
    }

    await RefreshToken.update(
      { revokedAt: new Date() },
      { where: { userId: targetId, revokedAt: null }, transaction }
    );

    await AuditLogService.record(
      {
        actorUserId: actorId,
        action: "user.sessions_revoked",
        targetType: "User",
        targetId,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      transaction
    );

    return user;
  });

  return toSafeUser(user);
};
