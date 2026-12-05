import { initBotId } from "botid/client/core";

initBotId({
  protect: [
    // Auth endpoints
    { path: "/api/auth/login", method: "POST" },
    { path: "/api/auth/register", method: "POST" },
    // Dashboard pages (Server Actions invoke POST to the active route)
    { path: "/today", method: "POST" },
    { path: "/tasks", method: "POST" },
    { path: "/calendar", method: "POST" },
    { path: "/habits", method: "POST" },
    { path: "/interviews", method: "POST" },
    { path: "/subscriptions", method: "POST" },
    { path: "/cashflow", method: "POST" },
    { path: "/fitness", method: "POST" },
    { path: "/api/v1/fitness/analyze-food", method: "POST" },
    { path: "/cards", method: "POST" },
    { path: "/credentials", method: "POST" },
    { path: "/analytics", method: "POST" },
    { path: "/settings", method: "POST" },
  ],
});
