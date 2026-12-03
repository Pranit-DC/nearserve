import { CalendarDays, CircleHelp, House, Search, UserRound } from "lucide-react";

export const customerNavigation = [
  { label: "Dashboard", href: "/customer/dashboard", icon: House },
  { label: "Find Workers", href: "/customer/search", icon: Search },
  { label: "My Bookings", href: "/customer/bookings", icon: CalendarDays },
  { label: "Profile", href: "/customer/profile", icon: UserRound },
  { label: "Help & Support", href: "/customer/help", icon: CircleHelp },
];
