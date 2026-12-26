import { useState } from "react";
import { getTheme, toggleTheme } from "../theme";

export function ThemeToggle() {
  const [theme, setTheme] = useState(getTheme);

  const handleClick = () => {
    toggleTheme();
    setTheme(getTheme());
  };

  // Shows the theme the button switches to.
  return (
    <button type="button" className="btn" onClick={handleClick}>
      {theme === "dark" ? "Light" : "Dark"}
    </button>
  );
}

