export type NavItem = { href: string; label: string; desc: string; icon: string };
export type NavGroup = { group: string; items: NavItem[] };

// Grouped by department so people look for "their" area first.
export const NAV: NavGroup[] = [
  { group: "Leadership", items: [
    { href: "/", label: "Command Center", desc: "Fleet pulse, risks and money at a glance", icon: "M3 12l9-8 9 8M5 10v10h14V10" },
    { href: "/economics", label: "Vehicle P&L", desc: "What each scooter earns after service", icon: "M12 3v18M17 7H9.5a3 3 0 000 6h5a3 3 0 010 6H6" },
    { href: "/reports", label: "Reports & Exports", desc: "CSV packs and the leadership brief", icon: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6" },
  ] },
  { group: "Operations", items: [
    { href: "/fleet", label: "Fleet Inventory", desc: "200 scooters, one living record each", icon: "M5 17a3 3 0 106 0 3 3 0 00-6 0zm8 0a3 3 0 106 0 3 3 0 00-6 0zM8 14l3-6h4l2 6M11 8H8" },
    { href: "/ops", label: "Cities & Hubs", desc: "4 cities, 9 hubs, mechanic scorecards", icon: "M3 21V9l9-6 9 6v12M9 21v-6h6v6" },
  ] },
  { group: "Workshop", items: [
    { href: "/service", label: "Service Desk · AI", desc: "Speak the fix; the agent writes the record", icon: "M14 7l3-3 3 3-3 3M4 20l9-9M12 6l6 6-9 9H3v-6z" },
    { href: "/parts", label: "Parts & Suppliers", desc: "Batch failures and supplier claims", icon: "M12 2l8 4.5v9L12 20l-8-4.5v-9zM12 11l8-4.5M12 11v9M12 11L4 6.5" },
  ] },
  { group: "Reliability", items: [{ href: "/risk", label: "Risk Radar", desc: "Failures predicted before riders feel them", icon: "M12 3a9 9 0 100 18 9 9 0 000-18zm0 5a4 4 0 100 8 4 4 0 000-8zm0 4l5-5" }] },
  { group: "Riders", items: [{ href: "/rider", label: "Rider App", desc: "The health card in the rider’s pocket", icon: "M8 2h8a2 2 0 012 2v16a2 2 0 01-2 2H8a2 2 0 01-2-2V4a2 2 0 012-2zm4 17h.01" }] },
];
export const CASE_ITEM: NavItem = { href: "/strategy", label: "Case & ROI", desc: "Idea defence, competitors, top-5 ROI", icon: "M4 19V9m6 10V5m6 14v-7m4 7H2" };
export const GLOSSARY_ITEM: NavItem = { href: "/glossary", label: "Glossary", desc: "Every term explained in plain English", icon: "M4 5a2 2 0 012-2h12v16H6a2 2 0 00-2 2zM8 7h6M8 11h6" };
export const CITIES = ["Bengaluru", "Mumbai", "Hyderabad", "Delhi"];
