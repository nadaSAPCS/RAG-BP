const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

const envPath = path.join(__dirname, ".env");

console.log("CWD =", process.cwd());
console.log("ENV PATH =", envPath);
console.log("ENV FILE EXISTS =", fs.existsSync(envPath));

dotenv.config({ path: envPath });

const requiredEnvVars = [
  "SAP_BASE_URL",
  "SAP_USER",
  "SAP_PASSWORD",
  "SAP_CLIENT",
  "BP_API_PATH",
  "SO_API_PATH",
  "SALES_ORG",
  "DISTRIBUTION_CHANNEL",
  "DIVISION",
  "SALES_ORDER_TYPE",
  "REQUESTED_QTY_UNIT"
];

console.log("----- ENV CHECK -----");
for (const key of requiredEnvVars) {
  const value = process.env[key];

  if (key.toLowerCase().includes("password") || key.toLowerCase().includes("secret")) {
    console.log(`${key} =`, value ? "***SET***" : "MISSING");
  } else {
    console.log(`${key} =`, value || "MISSING");
  }
}
console.log("---------------------");

const missingVars = requiredEnvVars.filter((key) => !process.env[key]);

if (missingVars.length > 0) {
  console.error("Missing required environment variables:");
  for (const key of missingVars) {
    console.error(`- ${key}`);
  }
  process.exit(1);
}

const cds = require("@sap/cds");

module.exports = cds.server;