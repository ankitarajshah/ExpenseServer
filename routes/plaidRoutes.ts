import { Router } from "express";
import * as PlaidController from "../controllers/plaidController";
import { authenticate } from "../middlewares/authenticate";
import { validateRequest } from "../utils/validateRequest";
import { plaidItemIdParamSchema, exchangePublicTokenSchema } from "../validators/plaidValidators";

const router = Router();

router.use(authenticate);

router.post("/link-token", PlaidController.createLinkToken);
router.post(
  "/exchange-token",
  validateRequest(exchangePublicTokenSchema),
  PlaidController.exchangePublicToken
);
router.get("/items", PlaidController.listItems);
router.post(
  "/items/:id/sync",
  validateRequest(plaidItemIdParamSchema, "params"),
  PlaidController.syncTransactions
);
router.delete(
  "/items/:id",
  validateRequest(plaidItemIdParamSchema, "params"),
  PlaidController.removeItem
);

export default router;
