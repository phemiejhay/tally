import { Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { UpdateBanner } from "./components/UpdateBanner";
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

  return (
    <>
      <UpdateBanner />
      {session ? (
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
      ) : (
        <LoginPage />
      )}
    </>
  );
}
