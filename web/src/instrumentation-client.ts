import { initBotId } from "botid/client/core";

initBotId({
  protect: [
    // Public auth & AI photo endpoints
    { path: "/api/auth/login", method: "POST" },
    { path: "/api/auth/register", method: "POST" },
    { path: "/api/v1/fitness/analyze-food", method: "POST" },
  ],
});
