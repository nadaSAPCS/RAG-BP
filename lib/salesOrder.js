const { createSapClient, mustEnv, fetchCsrfToken } = require("./http");

function toSapDate(value) {
  if (!value) return null;

  const date = new Date(`${value}T00:00:00`);
  return `/Date(${date.getTime()})/`;
}

async function getOpenSalesOrders(customerId) {
  const client = createSapClient();
  const sapClient = mustEnv("SAP_CLIENT");
  const soPath = mustEnv("SO_API_PATH");

  const url =
    `${soPath}/A_SalesOrder` +
    `?$select=SalesOrder,CreationDate,SoldToParty,OverallSDProcessStatus` +
    `&$filter=SoldToParty eq '${customerId}'` +
    `&sap-client=${encodeURIComponent(sapClient)}`;

  const res = await client.get(url);
  const items = res.data?.d?.results || res.data?.value || [];

  return items.filter(
    (o) =>
      o.OverallSDProcessStatus !== "C" &&
      o.OverallSDProcessStatus !== "Completed"
  );
}

async function createSalesOrder(data) {
  const client = createSapClient();
  const sapClient = mustEnv("SAP_CLIENT");
  const soPath = mustEnv("SO_API_PATH");

  const payload = {
    SalesOrderType: mustEnv("SALES_ORDER_TYPE"),
    SalesOrganization: mustEnv("SALES_ORG"),
    DistributionChannel: mustEnv("DISTRIBUTION_CHANNEL"),
    OrganizationDivision: mustEnv("DIVISION"),
    SoldToParty: data.customerId,
    RequestedDeliveryDate: toSapDate(data.requestedDate),
    to_Item: [
      {
        Material: data.material,
        RequestedQuantity: String(data.quantity),
        RequestedQuantityUnit: mustEnv("REQUESTED_QTY_UNIT")
      }
    ]
  };

  const url = `${soPath}/A_SalesOrder?sap-client=${encodeURIComponent(sapClient)}`;

  console.log("SO CREATE URL:", url);
  console.log("SO CREATE PAYLOAD:", JSON.stringify(payload, null, 2));

  const { token, cookies } = await fetchCsrfToken(url);

  console.log("CSRF Token:", token);

  const res = await client.post(url, payload, {
    headers: {
      "Content-Type": "application/json",
      "x-csrf-token": token,
      Cookie: cookies.join("; ")
    }
  });

  const result = res.data?.d || res.data;
  return result.SalesOrder || result.SalesOrderID || "UNKNOWN";
}

module.exports = {
  getOpenSalesOrders,
  createSalesOrder
};