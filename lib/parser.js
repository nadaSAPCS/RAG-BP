function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function parsePrompt(prompt) {
  const p = prompt.toLowerCase();

  // Business Partner per ID lesen
  if (isReadBusinessPartnerByIdIntent(p)) {
    return {
      intent: "READ_BP_BY_ID",
      bpId: extractBpId(prompt)
    };
  }

  // Offene Aufträge lesen
  if (isReadOpenOrdersIntent(p)) {
    return {
      intent: "READ_OPEN_ORDERS",
      customerId: extractCustomerId(prompt),
      customerName: extractCustomerName(prompt)
    };
  }

  // Kunde per Name lesen
  if (isReadCustomerIntent(p)) {
    return {
      intent: "READ_CUSTOMER",
      customerId: extractCustomerId(prompt),
      customerName: extractCustomerName(prompt)
    };
  }

  // Kunde anlegen
  if (isCreateCustomerIntent(p)) {
    return {
      intent: "CREATE_CUSTOMER",
      customerName: extractCustomerName(prompt)
    };
  }

  // Auftrag anlegen
  if (isCreateSalesOrderIntent(p)) {
    return {
      intent: "CREATE_SALES_ORDER",
      customerId: extractCustomerId(prompt),
      customerName: extractSalesOrderCustomerName(prompt),
      material: extractMaterial(prompt),
      quantity: extractQuantity(prompt),
      requestedDate: extractRequestedDate(prompt)
    };
  }

  return { intent: "UNKNOWN" };
}

function isReadBusinessPartnerByIdIntent(p) {
  return (
    (p.includes("business partner") || p.includes("bp")) &&
    (p.includes("id") || /\d{4,}/.test(p))
  );
}

function isReadOpenOrdersIntent(p) {
  const hasReadVerb =
    p.includes("zeig") ||
    p.includes("zeige") ||
    p.includes("anzeigen") ||
    p.includes("liste");

  const hasOrderWord =
    p.includes("auftrag") ||
    p.includes("aufträge");

  return hasReadVerb && hasOrderWord;
}

function isReadCustomerIntent(p) {
  const hasReadVerb =
    p.includes("zeig") ||
    p.includes("zeige") ||
    p.includes("anzeigen") ||
    p.includes("lies");

  const hasCustomerWord =
    p.includes("kunde") ||
    p.includes("kunden");

  const hasCreateVerb =
    p.includes("lege") ||
    p.includes("anlegen") ||
    p.includes("erstelle");

  const hasSalesOrderWord =
    p.includes("kundenauftrag") ||
    p.includes("auftrag") ||
    p.includes("offene aufträge");

  return hasReadVerb && hasCustomerWord && !hasCreateVerb && !hasSalesOrderWord;
}

function isCreateCustomerIntent(p) {
  const hasCreateVerb =
    p.includes("lege") ||
    p.includes("anlegen") ||
    p.includes("erstelle");

  const hasCustomerWord =
    p.includes("kunde") ||
    p.includes("kunden");

  const hasSalesOrderWord =
    p.includes("kundenauftrag") ||
    p.includes("auftrag");

  return hasCreateVerb && hasCustomerWord && !hasSalesOrderWord;
}

function isCreateSalesOrderIntent(p) {
  const hasCreateVerb =
    p.includes("lege") ||
    p.includes("anlegen") ||
    p.includes("erstelle");

  const hasSalesOrderWord =
    p.includes("kundenauftrag") ||
    p.includes("auftrag");

  return hasCreateVerb && hasSalesOrderWord;
}

function extractBpId(prompt) {
  const match = prompt.match(/\b(\d{4,})\b/);
  return match ? match[1] : null;
}

function extractCustomerId(prompt) {
  const patterns = [
    /\bkundennummer\s+(\d{4,})\b/i,
    /\bcustomer\s+id\s+(\d{4,})\b/i
  ];

  for (const pattern of patterns) {
    const match = prompt.match(pattern);
    if (match) return match[1];
  }

  return null;
}

function extractSalesOrderCustomerName(prompt) {
  const patterns = [
    /\bfür\s+kunde\s+(.+?)(?=\s+über\s+material\b|\s+material\b|,|\.|$)/i,
    /\bfür\s+kunden\s+(.+?)(?=\s+über\s+material\b|\s+material\b|,|\.|$)/i
  ];

  for (const pattern of patterns) {
    const match = prompt.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }

  return null;
}

function extractCustomerName(prompt) {
  const patterns = [
    /\bvon der kunde\s+(.+?)(?=\s+mit\b|\s+und\b|\s+für\b|\s+zum\b|\s+zur\b|\s+am\b|\s+an\b|\s+anzeigen\b|\s+zeigen\b|\s+zeig\b|\s+lies\b|,|\.|$)/i,
    /\bvon dem kunden\s+(.+?)(?=\s+mit\b|\s+und\b|\s+für\b|\s+zum\b|\s+zur\b|\s+am\b|\s+an\b|\s+anzeigen\b|\s+zeigen\b|\s+zeig\b|\s+lies\b|,|\.|$)/i,
    /\bvon den kunden\s+(.+?)(?=\s+mit\b|\s+und\b|\s+für\b|\s+zum\b|\s+zur\b|\s+am\b|\s+an\b|\s+anzeigen\b|\s+zeigen\b|\s+zeig\b|\s+lies\b|,|\.|$)/i,
    /\bden kunden\s+(.+?)(?=\s+mit\b|\s+und\b|\s+für\b|\s+zum\b|\s+zur\b|\s+am\b|\s+an\b|\s+anzeigen\b|\s+zeigen\b|\s+zeig\b|\s+lies\b|,|\.|$)/i,
    /\bdie kunden\s+(.+?)(?=\s+mit\b|\s+und\b|\s+für\b|\s+zum\b|\s+zur\b|\s+am\b|\s+an\b|\s+anzeigen\b|\s+zeigen\b|\s+zeig\b|\s+lies\b|,|\.|$)/i,
    /\bkunde\s+(.+?)(?=\s+über\s+material\b|\s+material\b|\s+mit\b|\s+und\b|\s+für\b|\s+zum\b|\s+zur\b|\s+am\b|\s+an\b|\s+anzeigen\b|\s+zeigen\b|\s+zeig\b|\s+lies\b|,|\.|$)/i,
    /\bkunden\s+(.+?)(?=\s+über\s+material\b|\s+material\b|\s+mit\b|\s+und\b|\s+für\b|\s+zum\b|\s+zur\b|\s+am\b|\s+an\b|\s+anzeigen\b|\s+zeigen\b|\s+zeig\b|\s+lies\b|,|\.|$)/i
  ];

  for (const pattern of patterns) {
    const match = prompt.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }

  return null;
}

function extractMaterial(prompt) {
  const match = prompt.match(/material\s+([A-Za-z0-9\-_]+)/i);
  return match ? match[1] : null;
}

function extractQuantity(prompt) {
  const match = prompt.match(/(\d+)\s*(stück|stueck)/i);
  return match ? Number(match[1]) : null;
}

function extractRequestedDate(prompt) {
  const p = prompt.toLowerCase();

  if (p.includes("zwei wochen")) return addDays(14);
  if (p.includes("eine woche")) return addDays(7);
  if (p.includes("morgen")) return addDays(1);

  return null;
}

module.exports = { parsePrompt };