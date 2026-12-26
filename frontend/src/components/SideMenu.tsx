import { Link } from "react-router-dom";

export type SideMenuLink = { label: string; to: string };

export function SideMenu({ links }: { links: SideMenuLink[] }) {
  return (
    <nav className="card" style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 180 }}>
      {links.map((link) => (
        <Link key={link.to} to={link.to} className="text-text hover:text-safe">
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

