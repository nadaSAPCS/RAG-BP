sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, MessageToast, MessageBox) {
    "use strict";

    return Controller.extend("project1.controller.View1", {
        onInit: function () {
            this._preview = "";
        },

        onAsk: async function () {
            const sPrompt = this.byId("promptInput").getValue().trim();

            if (!sPrompt) {
                MessageToast.show("Bitte gib eine Eingabe ein.");
                return;
            }

            this._setBusy(true);
            this.byId("confirmButton").setVisible(false);
            this.byId("previewPanel").setVisible(false);

            try {
                const oResponse = await fetch("/odata/v4/copilot/ask", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        prompt: sPrompt
                    })
                });

                const oData = await oResponse.json();
                const oResult = oData.value || oData;

                this.byId("answerText").setText(oResult.answer || "Keine Antwort erhalten.");

                if (oResult.status === "NEEDS_CONFIRMATION") {
                    this._preview = oResult.preview || "";
                    this.byId("previewText").setValue(this._preview);
                    this.byId("previewPanel").setVisible(true);
                    this.byId("confirmButton").setVisible(true);
                } else {
                    this._preview = "";
                    this.byId("previewText").setValue("");
                }
            } catch (e) {
                MessageBox.error("Fehler beim Senden der Anfrage.");
            } finally {
                this._setBusy(false);
            }
        },

        onConfirm: async function () {
            if (!this._preview) {
                MessageToast.show("Kein Preview zur Bestätigung vorhanden.");
                return;
            }

            this._setBusy(true);

            try {
                const oResponse = await fetch("/odata/v4/copilot/confirmCreate", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        preview: this._preview
                    })
                });

                const oData = await oResponse.json();
                const oResult = oData.value || oData;

                this.byId("answerText").setText(oResult.answer || "Bestätigung abgeschlossen.");
                this.byId("confirmButton").setVisible(false);
                this.byId("previewPanel").setVisible(false);
                this._preview = "";
            } catch (e) {
                MessageBox.error("Fehler bei der Bestätigung.");
            } finally {
                this._setBusy(false);
            }
        },

        _setBusy: function (bBusy) {
            this.byId("busyIndicator").setVisible(bBusy);
            this.byId("askButton").setEnabled(!bBusy);
            this.byId("confirmButton").setEnabled(!bBusy);
        }
    });
});