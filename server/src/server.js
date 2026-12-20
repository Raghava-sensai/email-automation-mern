import app from "./app.js";
import { env, validateEnv } from "./config/env.js";
import { connectDB, registerShutdownHandlers } from "./config/db.js";
import { getEmailProvider } from "./services/emailService.js";

const start = async () => {
  try {
    validateEnv({ requireMongo: true });
    await connectDB(env.MONGODB_URI);
    console.log("Connected to MongoDB");

    const server = app.listen(env.PORT, () => {
      console.log(
        `Server listening on http://localhost:${env.PORT} [Email provider: ${getEmailProvider()}]`
      );
    });

    registerShutdownHandlers(server);
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

start();
