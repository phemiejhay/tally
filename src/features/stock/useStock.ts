import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../db/db";
import { sumByProduct } from "../../db/stock";

// Returns a Map of productId -> units in stock (undefined while loading)
export function useStock(): Map<string, number> | undefined {
  return useLiveQuery(
    async () => sumByProduct(await db.stockMovements.toArray()),
    [],
  );
}
