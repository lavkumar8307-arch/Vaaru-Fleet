export type Role = "driver" | "customer" | "admin";

const ROLE_KEY = "vf_role";
const TOKEN_KEY = "vf_token";

export const API_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:4000/api";

export function getRole(): Role | null {
  const value = localStorage.getItem(ROLE_KEY);
  return value === "driver" || value === "customer" || value === "admin"
    ? value
    : null;
}

export function setRole(role: Role | null): void {
  if (role === null) {
    localStorage.removeItem(ROLE_KEY);
  } else {
    localStorage.setItem(ROLE_KEY, role);
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token === null) {
    localStorage.removeItem(TOKEN_KEY);
  } else {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function setSession(role: Role, token: string): void {
  setRole(role);
  setToken(token);
}

export function clearSession(): void {
  setRole(null);
  setToken(null);
}