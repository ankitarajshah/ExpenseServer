import { SystemSetting, SystemSettingValue } from "../models/systemSetting";
import { AppError } from "../utils/AppError";
import sequelize from "../config/sequelize";
import * as AuditLogService from "./auditLogService";

interface ActionMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

// The request-body validator (validators/adminValidators.ts) only checks
// "is this a boolean/number/string" — any key would accept any of the
// three. That let a client send `{"value":"false"}` (a *string*) to a
// boolean setting: it passed the generic check, got stored as-is, and every
// typed getter below silently treated it as "not actually a boolean" and
// fell back to its safe default — so `registrationEnabled` visibly "updated
// successfully" while actually staying enabled the whole time. Validating
// the exact expected type (and sane bounds) per key here closes that
// fail-open gap.
const SETTING_VALIDATORS: Record<string, (value: SystemSettingValue) => boolean> = {
  maintenanceMode: (value) => typeof value === "boolean",
  registrationEnabled: (value) => typeof value === "boolean",
  maxBulkInsertSize: (value) =>
    typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 10000,
};

export const listSettings = async () => {
  return SystemSetting.findAll({ order: [["key", "ASC"]] });
};

export const getSetting = async (key: string) => {
  return SystemSetting.findByPk(key);
};

export const updateSetting = async (
  key: string,
  value: SystemSettingValue,
  actorUserId: string,
  meta: ActionMeta
) => {
  const isValid = SETTING_VALIDATORS[key];
  if (isValid && !isValid(value)) {
    throw new AppError(`Invalid value for setting "${key}".`, 400);
  }

  // The mutation and its audit-log entry must commit together — without
  // this, an error in the audit-log write (a future constraint, a transient
  // DB hiccup) would surface as a 500 on a setting change that had already
  // durably committed, with no record of it ever having happened.
  return sequelize.transaction(async (transaction) => {
    const setting = await SystemSetting.findByPk(key, { transaction });
    if (!setting) {
      throw new AppError(`Unknown setting "${key}".`, 404);
    }

    const oldValue = setting.value;
    setting.value = value;
    setting.updatedByUserId = actorUserId;
    await setting.save({ transaction });

    await AuditLogService.record(
      {
        actorUserId,
        action: "setting.updated",
        targetType: "SystemSetting",
        targetId: key,
        metadata: { from: oldValue, to: value },
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      transaction
    );

    return setting;
  });
};

// Typed convenience getters used elsewhere in the app. Each defaults sanely
// if its row is ever missing (deleted directly in the DB, a fresh
// environment that hasn't been seeded, etc.) rather than throwing and
// taking down whatever feature depends on it. Now that updateSetting
// enforces the correct type per key, `typeof` mismatches here should only
// ever happen via that missing-row case, not a stored wrong-typed value.
export const isMaintenanceModeEnabled = async (): Promise<boolean> => {
  const setting = await getSetting("maintenanceMode");
  return typeof setting?.value === "boolean" ? setting.value : false;
};

export const isRegistrationEnabled = async (): Promise<boolean> => {
  const setting = await getSetting("registrationEnabled");
  return typeof setting?.value === "boolean" ? setting.value : true;
};

export const getMaxBulkInsertSize = async (): Promise<number> => {
  const setting = await getSetting("maxBulkInsertSize");
  return typeof setting?.value === "number" ? setting.value : 100;
};
