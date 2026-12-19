import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { HomePage } from "./pages/HomePage";
import { SellPage } from "./pages/SellPage";
import { StockPage } from "./pages/StockPage";
import { CustomersPage } from "./pages/CustomersPage";
import { ReportsPage } from "./pages/ReportsPage";
import { LoginPage } from "./pages/LoginPage";
import { ComingSoon } from "./pages/ComingSoon";
import { useSession } from "./auth/useSession";

export default function App() {
  const session = useSession();

  // Not signed in: show the login screen instead of the app
  if (!session) return <LoginPage />;

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="sell" element={<SellPage />} />
        <Route path="stock" element={<StockPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route
          path="*"
          element={
            <ComingSoon
              title="Page not found"
              text="That page doesn’t exist."
            />
          }
        />
      </Route>
    </Routes>
  );
}
