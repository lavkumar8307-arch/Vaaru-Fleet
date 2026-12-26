import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function TopBar({ right }: { right?: ReactNode }) {
  return (
    <header className="topbar">
      <Link to="/" className="brand" style={{ color: "inherit", textDecoration: "none" }}>
        Vaaru Fleet
      </Link>
      <div style={{ display: "flex", gap: 10 }}>{right}</div>
    </header>
  );
}

