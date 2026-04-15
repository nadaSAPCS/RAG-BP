const cds = require("@sap/cds");
const { parsePrompt } = require("../lib/parser");
const {
  resolveCustomerByName,
  resolveCustomerById,
  readBusinessPartnerById,
  createBusinessPartner
} = require("../lib/businessPartner");
const { getOpenSalesOrders, createSalesOrder } = require("../lib/salesOrder");

module.exports = cds.service.impl(function () {
  this.on("ask", async (req) => {
    try {
      const prompt = req.data.prompt?.trim();

      if (!prompt) {
        return {
          answer: "Bitte gib eine Eingabe ein.",
          status: "ERROR",
          preview: ""
        };
      }

      const parsed = parsePrompt(prompt);

      if (parsed.intent === "READ_BP_BY_ID") {
        if (!parsed.bpId) {
          return {
            answer: "Keine Business Partner ID erkannt.",
            status: "ERROR",
            preview: ""
          };
        }

        const bp = await readBusinessPartnerById(parsed.bpId);

        if (!bp) {
          return {
            answer: `Kein Business Partner mit ID ${parsed.bpId} gefunden.`,
            status: "ERROR",
            preview: ""
          };
        }

        return {
          answer: `Ich habe den Business Partner ${bp.name} (${bp.bpId}) gefunden.${bp.customerId ? ` Zugehörige Kundennummer: ${bp.customerId}.` : ""}`,
          status: "INFO",
          preview: JSON.stringify(bp, null, 2)
        };
      }

      if (parsed.intent === "READ_CUSTOMER") {
        let customer;

        if (parsed.customerId) {
          customer = await resolveCustomerById(parsed.customerId);
        } else {
          customer = await resolveCustomerByName(parsed.customerName);
        }

        if (customer?.multiple) {
          return {
            answer: `Ich habe mehrere Kunden zu "${parsed.customerName}" gefunden: ${customer.options.join(", ")}. Bitte präzisiere den Kunden.`,
            status: "ERROR",
            preview: ""
          };
        }

        if (!customer?.customerId && !customer?.bpId) {
          return {
            answer: `Kein Kunde zu "${parsed.customerName || parsed.customerId}" gefunden.`,
            status: "ERROR",
            preview: ""
          };
        }

        const bp = await readBusinessPartnerById(customer.bpId);

        if (!bp) {
          return {
            answer: `Ich konnte keine Detaildaten für Kunde "${parsed.customerName || parsed.customerId}" finden.`,
            status: "ERROR",
            preview: ""
          };
        }

        return {
          answer: `Ich habe den Kunden ${bp.name} (${bp.bpId}) gefunden.${bp.customerId ? ` Kundennummer: ${bp.customerId}.` : ""}`,
          status: "INFO",
          preview: JSON.stringify(bp, null, 2)
        };
      }

      if (parsed.intent === "CREATE_CUSTOMER") {
        if (!parsed.customerName) {
          return {
            answer: "Ich konnte keinen Kundennamen erkennen.",
            status: "ERROR",
            preview: ""
          };
        }

        const result = await createBusinessPartner(parsed.customerName);

        return {
          answer: `Der Kunde ${result.name} wurde erfolgreich angelegt. Business Partner ID: ${result.bpId}${result.customerId ? `, Kundennummer: ${result.customerId}` : ""}`,
          status: "SUCCESS",
          preview: JSON.stringify(result, null, 2)
        };
      }

      if (parsed.intent === "READ_OPEN_ORDERS") {
        let customer;

        if (parsed.customerId) {
          customer = await resolveCustomerById(parsed.customerId);
        } else {
          customer = await resolveCustomerByName(parsed.customerName);
        }

        if (customer?.multiple) {
          return {
            answer: `Ich habe mehrere Kunden zu "${parsed.customerName}" gefunden: ${customer.options.join(", ")}. Bitte präzisiere den Kunden.`,
            status: "ERROR",
            preview: ""
          };
        }

        if (!customer?.customerId) {
          return {
            answer: `Kein Kunde zu "${parsed.customerName || parsed.customerId}" gefunden.`,
            status: "ERROR",
            preview: ""
          };
        }

        const orders = await getOpenSalesOrders(customer.customerId);

        if (!orders.length) {
          return {
            answer: `Für Kunde ${customer.name || parsed.customerName || customer.customerId} (${customer.customerId}) wurden keine offenen Aufträge gefunden.`,
            status: "INFO",
            preview: JSON.stringify({ customer, orders: [] }, null, 2)
          };
        }

        const summary = orders
          .map(
            (o) =>
              `Auftrag ${o.SalesOrder}, Datum ${o.CreationDate}, Status ${o.OverallSDProcessStatus}`
          )
          .join("; ");

        return {
          answer: `Für Kunde ${customer.name || parsed.customerName || customer.customerId} (${customer.customerId}) habe ich ${orders.length} offene Aufträge gefunden: ${summary}`,
          status: "INFO",
          preview: JSON.stringify({ customer, orders }, null, 2)
        };
      }

      if (parsed.intent === "CREATE_SALES_ORDER") {
        if (!parsed.customerId && !parsed.customerName) {
          return {
            answer: "Ich konnte keinen Kunden erkennen.",
            status: "ERROR",
            preview: ""
          };
        }

        if (!parsed.material) {
          return {
            answer: "Ich konnte kein Material erkennen.",
            status: "ERROR",
            preview: ""
          };
        }

        if (!parsed.quantity) {
          return {
            answer: "Ich konnte keine Menge erkennen.",
            status: "ERROR",
            preview: ""
          };
        }

        let customer;
        let customerWasCreated = false;

        if (parsed.customerId) {
          customer = await resolveCustomerById(parsed.customerId);
        } else {
          customer = await resolveCustomerByName(parsed.customerName);
        }

        if (customer?.multiple) {
          return {
            answer: `Ich habe mehrere Kunden zu "${parsed.customerName}" gefunden: ${customer.options.join(", ")}. Bitte präzisiere den Kunden.`,
            status: "ERROR",
            preview: ""
          };
        }

        if (!customer?.customerId) {
          if (!parsed.customerName) {
            return {
              answer: `Kein Kunde zu "${parsed.customerId}" gefunden.`,
              status: "ERROR",
              preview: ""
            };
          }

          const created = await createBusinessPartner(parsed.customerName);
          customerWasCreated = true;

          customer = {
            customerId: created.customerId || null,
            bpId: created.bpId || null,
            name: created.name || parsed.customerName
          };

          if (!customer.customerId && customer.bpId) {
            const bp = await readBusinessPartnerById(customer.bpId);

            customer = {
              customerId: bp?.customerId || null,
              bpId: customer.bpId,
              name: bp?.name || customer.name
            };
          }
        }

        if (!customer?.customerId) {
          return {
            answer: `Der Kunde "${parsed.customerName || parsed.customerId}" wurde ${customerWasCreated ? "angelegt, aber es konnte keine Kundennummer ermittelt werden." : "nicht gefunden."}`,
            status: "ERROR",
            preview: ""
          };
        }

        const preview = {
          customerId: customer.customerId,
          customerName: customer.name || parsed.customerName,
          material: parsed.material,
          quantity: parsed.quantity,
          requestedDate: parsed.requestedDate
        };

        return {
          answer: `${customerWasCreated ? `Der Kunde ${preview.customerName} wurde automatisch angelegt. ` : ""}Ich habe verstanden: Kunde ${preview.customerName} (${preview.customerId}), Material ${preview.material}, Menge ${preview.quantity}, Wunschlieferdatum ${preview.requestedDate}. Soll ich den Auftrag anlegen?`,
          status: "NEEDS_CONFIRMATION",
          preview: JSON.stringify(preview, null, 2)
        };
      }

      return {
        answer: "Ich konnte die Anfrage nicht eindeutig verstehen.",
        status: "ERROR",
        preview: ""
      };
    } catch (e) {
      console.error(
        "ASK ERROR:",
        JSON.stringify(e?.response?.data, null, 2) || e.message
      );
      req.error(500, e?.response?.data || e.message);
    }
  });

  this.on("confirmCreate", async (req) => {
    try {
      const preview = JSON.parse(req.data.preview || "{}");

      if (!preview.customerId || !preview.material || !preview.quantity) {
        return req.error(400, "Preview ist unvollständig.");
      }

      const salesOrder = await createSalesOrder(preview);

      return {
        answer: `Der Kundenauftrag wurde erfolgreich angelegt. Auftragsnummer: ${salesOrder}`,
        salesOrder
      };
    } catch (e) {
      console.error(
        "CONFIRM ERROR:",
        JSON.stringify(e?.response?.data, null, 2) || e.message
      );
      req.error(500, e?.response?.data || e.message);
    }
  });
});