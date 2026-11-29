import type { CurrencyCode, PaymentMethod } from "./types";
import { formatMoney, PAYMENT_LABELS } from "./demo-store";

export type ThermalWidth = "58mm" | "80mm";

export interface ReceiptLineItem {
  name: string;
  qty: number;
  unitPrice: number;
}

export interface ThermalReceiptData {
  docType: "pos_receipt" | "ceremony_quote" | "delivery_note";
  reference: string;
  organizationName: string;
  organizationAddress: string;
  organizationPhone: string;
  dateTime: string;
  actorName: string;
  customerName?: string;
  customerPhone?: string;
  items: ReceiptLineItem[];
  totalAmount: number;
  paidAmount?: number;
  changeDue?: number;
  balanceDue?: number;
  paymentMethod?: PaymentMethod;
  paymentRef?: string;
  notes?: string;
  currency: CurrencyCode;
  signatureDataUrl?: string;
  signedBy?: string;
  signedAt?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Construit un texte de reçu propre, lisible et structuré pour WhatsApp ou copier-coller.
 */
export function formatReceiptText(data: ThermalReceiptData): string {
  const title =
    data.docType === "delivery_note"
      ? "BON DE LIVRAISON"
      : data.docType === "ceremony_quote"
        ? "REÇU / DEVIS COMMANDE"
        : "TICKET DE CAISSE";

  const lines: string[] = [
    `*${data.organizationName}*`,
    data.organizationAddress,
    `Tél : ${data.organizationPhone}`,
    `--------------------------------`,
    `*${title}* · Réf : ${data.reference}`,
    `Date : ${data.dateTime}`,
  ];

  if (data.customerName) lines.push(`Client : ${data.customerName}`);
  lines.push(`Opérateur : ${data.actorName}`);
  lines.push(`--------------------------------`);

  for (const item of data.items) {
    const lineTotal = item.qty * item.unitPrice;
    lines.push(
      `• ${item.qty}× ${item.name} — ${formatMoney(lineTotal, data.currency)}`
    );
  }

  lines.push(`--------------------------------`);
  lines.push(`*TOTAL : ${formatMoney(data.totalAmount, data.currency)}*`);

  if (typeof data.paidAmount === "number" && data.paidAmount > 0) {
    lines.push(`Versé / Encaissé : ${formatMoney(data.paidAmount, data.currency)}`);
  }
  if (typeof data.balanceDue === "number" && data.balanceDue > 0) {
    lines.push(`*Reste à payer : ${formatMoney(data.balanceDue, data.currency)}*`);
  }
  if (typeof data.changeDue === "number" && data.changeDue > 0) {
    lines.push(`Monnaie rendue : ${formatMoney(data.changeDue, data.currency)}`);
  }
  if (data.paymentMethod) {
    lines.push(
      `Règlement : ${PAYMENT_LABELS[data.paymentMethod]}${data.paymentRef ? ` (${data.paymentRef})` : ""}`
    );
  }
  if (data.notes) {
    lines.push(`Note : ${data.notes}`);
  }
  if (data.signedBy) {
    lines.push(`✅ Signé à la remise par : ${data.signedBy} (${data.signedAt || ""})`);
  }

  lines.push(`--------------------------------`);
  lines.push(`Merci pour votre confiance — D-lices`);
  return lines.join("\n");
}

/**
 * Construit le lien WhatsApp prêt à envoyer en 1 clic (mobile & desktop).
 */
export function buildWhatsAppUrl(data: ThermalReceiptData, overridePhone?: string): string {
  const rawPhone = (overridePhone ?? data.customerPhone ?? "").replace(/[^\d]/g, "");
  const encodedText = encodeURIComponent(formatReceiptText(data));
  return rawPhone
    ? `https://wa.me/${rawPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

/**
 * Ouvre une fenêtre dédiée calibrée pour imprimante thermique 58mm ou 80mm (USB / Bluetooth OS).
 */
export function printThermalReceipt(data: ThermalReceiptData, width: ThermalWidth): boolean {
  if (typeof window === "undefined") return false;
  const printWin = window.open("", "_blank", "width=420,height=680");
  if (!printWin) return false;

  const docTitle =
    data.docType === "delivery_note"
      ? "BON DE LIVRAISON"
      : data.docType === "ceremony_quote"
        ? "REÇU COMMANDE / CÉRÉMONIE"
        : "TICKET DE CAISSE";

  const itemsHtml = data.items
    .map((item) => {
      const sub = formatMoney(item.qty * item.unitPrice, data.currency);
      return `
        <tr>
          <td style="padding:3px 0;vertical-align:top;">${item.qty}x ${escapeHtml(item.name)}</td>
          <td style="padding:3px 0;text-align:right;white-space:nowrap;vertical-align:top;">${escapeHtml(sub)}</td>
        </tr>`;
    })
    .join("");

  const signatureHtml = data.signatureDataUrl
    ? `
      <div style="margin-top:8px;padding-top:6px;border-top:1px dashed #000;text-align:center;">
        <div style="font-size:10px;font-weight:700;">PREUVE DE REMISE SIGNÉE</div>
        <img src="${data.signatureDataUrl}" alt="Signature" style="max-width:100%;max-height:72px;margin:4px auto;display:block;" />
        <div style="font-size:10px;">${escapeHtml(data.signedBy || "Réceptionnaire")} · ${escapeHtml(data.signedAt || "")}</div>
      </div>`
    : "";

  const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docTitle)} ${escapeHtml(data.reference)}</title>
  <style>
    @page { size: ${width} auto; margin: 0; }
    * { box-sizing: border-box; }
    body {
      width: ${width};
      margin: 0 auto;
      padding: ${width === "58mm" ? "6px 5px 14px" : "10px 8px 18px"};
      font-family: "Courier New", Courier, monospace;
      font-size: ${width === "58mm" ? "11px" : "12px"};
      line-height: 1.35;
      color: #000;
      background: #fff;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .sep { border-top: 1px dashed #000; margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; }
    .row { display: flex; justify-content: space-between; gap: 6px; margin: 2px 0; }
  </style>
</head>
<body>
  <div class="center">
    <div class="bold" style="font-size:${width === "58mm" ? "13px" : "15px"};">${escapeHtml(data.organizationName)}</div>
    <div style="font-size:10px;">${escapeHtml(data.organizationAddress)}</div>
    <div style="font-size:10px;">Tél : ${escapeHtml(data.organizationPhone)}</div>
  </div>
  <div class="sep"></div>
  <div class="center bold">${escapeHtml(docTitle)}</div>
  <div class="row"><span>Réf :</span><span class="bold">${escapeHtml(data.reference)}</span></div>
  <div class="row"><span>Date :</span><span>${escapeHtml(data.dateTime)}</span></div>
  ${data.customerName ? `<div class="row"><span>Client :</span><span>${escapeHtml(data.customerName)}</span></div>` : ""}
  <div class="row"><span>Agent :</span><span>${escapeHtml(data.actorName)}</span></div>
  <div class="sep"></div>
  <table>${itemsHtml}</table>
  <div class="sep"></div>
  <div class="row bold" style="font-size:${width === "58mm" ? "13px" : "14px"};">
    <span>TOTAL</span>
    <span>${escapeHtml(formatMoney(data.totalAmount, data.currency))}</span>
  </div>
  ${typeof data.paidAmount === "number" && data.paidAmount > 0 ? `<div class="row"><span>Versé :</span><span>${escapeHtml(formatMoney(data.paidAmount, data.currency))}</span></div>` : ""}
  ${typeof data.balanceDue === "number" && data.balanceDue > 0 ? `<div class="row bold"><span>Reste dû :</span><span>${escapeHtml(formatMoney(data.balanceDue, data.currency))}</span></div>` : ""}
  ${typeof data.changeDue === "number" && data.changeDue > 0 ? `<div class="row"><span>Monnaie :</span><span>${escapeHtml(formatMoney(data.changeDue, data.currency))}</span></div>` : ""}
  ${data.paymentMethod ? `<div class="row"><span>Mode :</span><span>${escapeHtml(PAYMENT_LABELS[data.paymentMethod])}</span></div>` : ""}
  ${data.paymentRef ? `<div class="row"><span>Réf. Tx :</span><span>${escapeHtml(data.paymentRef)}</span></div>` : ""}
  ${data.notes ? `<div style="margin-top:5px;font-size:10px;">Note : ${escapeHtml(data.notes)}</div>` : ""}
  ${signatureHtml}
  <div class="sep"></div>
  <div class="center" style="font-size:10px;">Merci pour votre visite · D-lices</div>
  <script>
    window.onload = function () {
      window.focus();
      window.print();
      setTimeout(function () { window.close(); }, 350);
    };
  </script>
</body>
</html>`;

  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
  return true;
}
