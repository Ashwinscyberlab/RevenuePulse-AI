import app from "./app";
import { env } from "./config/env";

const PORT = parseInt(env.PORT, 10) || 3001;

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 AI Business Backend running on port ${PORT}`);
  console.log(`📡 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`🤖 AI Mode: ${env.USE_MOCK_AI === "true" ? "Mock / Local Simulation" : "OpenRouter API"}`);
  console.log(`=======================================================`);
});
