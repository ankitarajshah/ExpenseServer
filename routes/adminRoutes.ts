import { Router } from "express";
import * as AdminController from "../controllers/adminController";
import { authenticate } from "../middlewares/authenticate";
import { authorize } from "../middlewares/authorize";
import { validateRequest } from "../utils/validateRequest";
import {
  userIdParamSchema,
  changeRoleSchema,
  setActiveSchema,
  updateSettingSchema,
} from "../validators/adminValidators";

const router = Router();

// Every route on this router is admin-only.
router.use(authenticate, authorize("admin"));

router.get("/users", AdminController.listUsers);
router.get(
  "/users/:id",
  validateRequest(userIdParamSchema, "params"),
  AdminController.getUser
);
router.patch(
  "/users/:id/role",
  validateRequest(userIdParamSchema, "params"),
  validateRequest(changeRoleSchema),
  AdminController.changeUserRole
);
router.patch(
  "/users/:id/status",
  validateRequest(userIdParamSchema, "params"),
  validateRequest(setActiveSchema),
  AdminController.setUserActive
);
router.post(
  "/users/:id/revoke-sessions",
  validateRequest(userIdParamSchema, "params"),
  AdminController.revokeUserSessions
);

router.get("/settings", AdminController.listSettings);
router.patch(
  "/settings/:key",
  validateRequest(updateSettingSchema),
  AdminController.updateSetting
);

router.get("/audit-logs", AdminController.listAuditLogs);

export default router;
