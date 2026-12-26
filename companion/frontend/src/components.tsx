import { Link } from "react-router-dom";
import { toggleTheme } from "./theme";

export function TopBar({ right }: { right?: React.ReactNode }) {
  return (
    <header className="topbar">
      <Link to="/" className="brand" style={{ color: "inherit", textDecoration: "none" }}>Vaaru Fleet</Link>
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={toggleTheme}>Theme</button>
        {right}
      </div>
    </header>
  );
}
