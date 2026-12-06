import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../db/db";
import { sumDebtByCustomer } from "../../db/customers";

// Map of customerId -> kobo owed (undefined while loading)
export function useDebt(): Map<string, number> | undefined {
  return useLiveQuery(
    async () => sumDebtByCustomer(await db.debtEntries.toArray()),
    [],
  );
}
