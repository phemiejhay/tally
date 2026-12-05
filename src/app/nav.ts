import type { ComponentType } from "react";
import {
  HomeIcon,
  SellIcon,
  StockIcon,
  PeopleIcon,
  ReportsIcon,
} from "../components/icons";

export interface NavItem {
  path: string;
  label: string;
  icon: ComponentType;
}

export const NAV: NavItem[] = [
  { path: "/", label: "Home", icon: HomeIcon },
  { path: "/sell", label: "Sell", icon: SellIcon },
  { path: "/stock", label: "Stock", icon: StockIcon },
  { path: "/customers", label: "Customers", icon: PeopleIcon },
  { path: "/reports", label: "Reports", icon: ReportsIcon },
];
