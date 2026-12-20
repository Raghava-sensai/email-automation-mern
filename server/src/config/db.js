import mongoose from "mongoose";

export const connectDB = async (uri) => {
  mongoose.set("strictQuery", true);

  const isSrv = typeof uri === "string" && uri.trim().startsWith("mongodb+srv://");
  const options = isSrv
    ? {
        family: 4,
        autoSelectFamily: false,
        serverSelectionTimeoutMS: 10000
      }
    : {
        serverSelectionTimeoutMS: 10000
      };

  await mongoose.connect(uri, options);
  return mongoose.connection;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

export const getDBStatus = () => {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting"
  };
  return states[mongoose.connection.readyState] || "unknown";
};

export const registerShutdownHandlers = (server) => {
  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Closing HTTP server and MongoDB connection...`);
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};
