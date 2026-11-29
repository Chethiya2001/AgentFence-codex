"use client";
import { useEffect, useState } from "react";
export function ThemeToggle() { const [dark, setDark] = useState(true); useEffect(() => setDark(document.documentElement.dataset.theme !== "light"), []); function toggle() { const next = !dark; document.documentElement.dataset.theme = next ? "dark" : "light"; localStorage.setItem("agentfence-theme", next ? "dark" : "light"); setDark(next); } return <button className="themeToggle" onClick={toggle} aria-label="Toggle color theme">{dark ? "Light mode" : "Dark mode"}</button>; }
