const mongoose = require("mongoose");
const os = require("node:os");
const env = require("./env");

async function connectDatabase(uri = env.MONGODB_URI) {
  await mongoose.connect(uri, {
    dbName: "pulseWatcher",
    runtimeAdapters: { os },
  });
  return mongoose.connection;
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDatabase, disconnectDatabase };
