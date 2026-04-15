const axios = require("axios");

function mustEnv(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

function createSapClient() {
  return axios.create({
    baseURL: mustEnv("SAP_BASE_URL"),
    auth: {
      username: mustEnv("SAP_USER"),
      password: mustEnv("SAP_PASSWORD")
    },
    headers: {
      Accept: "application/json"
    },
    timeout: 60000
  });
}

async function fetchCsrfToken(relativeUrl) {
  const client = createSapClient();

  const res = await client.get(relativeUrl, {
    headers: {
      "x-csrf-token": "Fetch"
    }
  });

  const token = res.headers["x-csrf-token"];
  const cookies = res.headers["set-cookie"] || [];

  if (!token) {
    throw new Error("Kein CSRF-Token erhalten");
  }

  return {
    token,
    cookies
  };
}

module.exports = {
  createSapClient,
  mustEnv,
  fetchCsrfToken
};