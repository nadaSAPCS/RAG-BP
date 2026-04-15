const { createSapClient, mustEnv, fetchCsrfToken } = require("./http");

/**
 * Escaped String für OData (wichtig bei ' im Namen)
 */
function escapeODataString(value) {
  return String(value).replace(/'/g, "''");
}

/**
 * Kunde anhand Name suchen (über Business Partner API)
 */
async function resolveCustomerByName(customerName) {
  try {
    if (!customerName) {
      return { customerId: null };
    }

    const client = createSapClient();
    const sapClient = mustEnv("SAP_CLIENT");
    const bpPath = mustEnv("BP_API_PATH");

    const safeName = escapeODataString(customerName);

    const url =
      `${bpPath}/A_BusinessPartner` +
      `?$select=BusinessPartner,BusinessPartnerFullName,Customer` +
      `&$filter=substringof('${safeName}',BusinessPartnerFullName) and Customer ne ''` +
      `&sap-client=${encodeURIComponent(sapClient)}`;

    console.log("BP Request URL:", url);

    const res = await client.get(url);
    const items = res.data?.d?.results || res.data?.value || [];

    const customers = items.map((i) => ({
      customerId: i.Customer,
      bpId: i.BusinessPartner,
      name: i.BusinessPartnerFullName
    }));

    if (customers.length === 0) {
      return { customerId: null };
    }

    if (customers.length === 1) {
      return customers[0];
    }

    return {
      multiple: true,
      options: customers.map((c) => `${c.name} (${c.customerId})`)
    };
  } catch (e) {
    console.error("BP ERROR:", e?.response?.data || e.message);
    throw e;
  }
}

/**
 * Kunde anhand Kundennummer suchen
 */
async function resolveCustomerById(customerId) {
  try {
    if (!customerId) {
      return { customerId: null };
    }

    const client = createSapClient();
    const sapClient = mustEnv("SAP_CLIENT");
    const bpPath = mustEnv("BP_API_PATH");

    const url =
      `${bpPath}/A_BusinessPartner` +
      `?$select=BusinessPartner,BusinessPartnerFullName,Customer` +
      `&$filter=Customer eq '${customerId}'` +
      `&sap-client=${encodeURIComponent(sapClient)}`;

    console.log("BP Request By Customer ID URL:", url);

    const res = await client.get(url);
    const items = res.data?.d?.results || res.data?.value || [];

    if (!items.length) {
      return { customerId: null };
    }

    const first = items[0];

    return {
      customerId: first.Customer,
      bpId: first.BusinessPartner,
      name: first.BusinessPartnerFullName
    };
  } catch (e) {
    console.error("BP BY CUSTOMER ID ERROR:", e?.response?.data || e.message);
    throw e;
  }
}

/**
 * Business Partner anhand ID lesen
 */
async function readBusinessPartnerById(bpId) {
  try {
    if (!bpId) {
      return null;
    }

    const client = createSapClient();
    const sapClient = mustEnv("SAP_CLIENT");
    const bpPath = mustEnv("BP_API_PATH");

    const url =
      `${bpPath}/A_BusinessPartner('${bpId}')` +
      `?$select=BusinessPartner,BusinessPartnerFullName,Customer,BusinessPartnerCategory` +
      `&sap-client=${encodeURIComponent(sapClient)}`;

    console.log("BP READ BY ID URL:", url);

    const res = await client.get(url);
    const data = res.data?.d || res.data;

    if (!data || !data.BusinessPartner) {
      return null;
    }

    return {
      bpId: data.BusinessPartner,
      customerId: data.Customer || null,
      name: data.BusinessPartnerFullName || null,
      category: data.BusinessPartnerCategory || null
    };
  } catch (e) {
    if (e?.response?.status === 404) {
      return null;
    }
    console.error(
      "BP READ BY ID ERROR:",
      JSON.stringify(e?.response?.data, null, 2) || e.message
    );
    throw e;
  }
}

/**
 * Neuen Business Partner / Kunden anlegen
 */
async function createBusinessPartner(customerName) {
  try {
    if (!customerName) {
      throw new Error("customerName fehlt");
    }

    const client = createSapClient();
    const sapClient = mustEnv("SAP_CLIENT");
    const bpPath = mustEnv("BP_API_PATH");

    const url = `${bpPath}/A_BusinessPartner?sap-client=${encodeURIComponent(sapClient)}`;

    const payload = {
      BusinessPartnerCategory: "2",
      OrganizationBPName1: customerName,
      BusinessPartnerFullName: customerName,
      to_BusinessPartnerRole: [
        {
          BusinessPartnerRole: "FLCU00"
        },
        {
          BusinessPartnerRole: "FLCU01"
        }
      ],
      to_Customer: {},
      to_BusinessPartnerAddress: [
        {
          Country: "DE",
          Language: "DE"
        }
      ]
    };

    console.log("BP CREATE URL:", url);
    console.log("BP CREATE PAYLOAD:", JSON.stringify(payload, null, 2));

    const { token, cookies } = await fetchCsrfToken(url);

    const res = await client.post(url, payload, {
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": token,
        Cookie: cookies.join("; ")
      }
    });

    const result = res.data?.d || res.data;

    return {
      bpId: result.BusinessPartner,
      customerId: result.Customer || null,
      name:
        result.BusinessPartnerFullName ||
        result.OrganizationBPName1 ||
        customerName
    };
  } catch (e) {
    console.error(
      "BP CREATE ERROR DATA:",
      JSON.stringify(e?.response?.data, null, 2)
    );
    console.error("BP CREATE ERROR MESSAGE:", e.message);
    throw e;
  }
}

module.exports = {
  resolveCustomerByName,
  resolveCustomerById,
  readBusinessPartnerById,
  createBusinessPartner
};