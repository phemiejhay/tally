import { ProductForm } from "../features/products/ProductForm";
import { ProductList } from "../features/products/ProductList";

export function StockPage() {
  return (
    <div className="stack">
      <ProductForm />
      <ProductList />
    </div>
  );
}
