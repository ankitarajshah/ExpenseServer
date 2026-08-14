import { z } from "zod";

// Same reasoning as adminValidators.ts's userIdParamSchema — a malformed
// :id reaching PlaidItem.findOne({where:{id,...}}) throws a raw DB-driver
// error instead of a clean 400. plaidItem/plaidTransaction rows use UUID
// primary keys the same as every other model here.
export const plaidItemIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const exchangePublicTokenSchema = z.object({
  publicToken: z.string().min(1),
});
