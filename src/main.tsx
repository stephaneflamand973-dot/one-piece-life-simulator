import "@fontsource-variable/manrope";
import "@fontsource-variable/playfair-display";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./app.css";

const root = document.getElementById("root");
if (!root) throw new Error("Le point de montage de l’application est absent.");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
