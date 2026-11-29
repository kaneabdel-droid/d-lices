"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Printer, X } from "lucide-react";
import {
  buildWhatsAppUrl,
  formatReceiptText,
  printThermalReceipt,
  type ThermalReceiptData,
  type ThermalWidth,
} from "@/lib/receipts";
import { formatMoney, PAYMENT_LABELS } from "@/lib/demo-store";

interface ThermalReceiptModalProps {
  data: ThermalReceiptData | null;
  onClose: () => void;
}

export default function ThermalReceiptModal({ data, onClose }: ThermalReceiptModalProps) {
  const [width, setWidth] = useState<ThermalWidth>("80mm");
  const [waPhone, setWaPhone] = useState(data?.customerPhone || "");
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  const docTitle =
    data.docType === "delivery_note"
      ? "BON DE LIVRAISON"
      : data.docType === "ceremony_quote"
        ? "REÇU / DEVIS CÉRÉMONIE"
        : "TICKET DE CAISSE";

  const handleCopy = async () => {
    await navigator.clipboard?.writeText(formatReceiptText(data));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleWhatsApp = () => {
    const url = buildWhatsAppUrl(data, waPhone || data.customerPhone);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110D]/75 p-4 backdrop-blur-sm">
      <div className="bakery-card relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden p-5 sm:p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#6C594E] hover:bg-[#F2EBE0]"
          aria-label="Fermer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 pr-8">
          <h2 className="font-display text-lg font-semibold text-[#241813]">
            Aperçu Ticket Thermique &amp; Envoi WhatsApp
          </h2>
          <p className="text-xs text-[#6C594E]">
            Calibré pour imprimantes thermiques POS 58 mm / 80 mm (USB &amp; Bluetooth) et partage client instantané.
          </p>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto md:grid-cols-12">
          {/* Aperçu Rouleau Papier Thermique */}
          <div className="flex justify-center rounded-2xl bg-[#EAE0D5] p-4 md:col-span-7">
            <div
              className={`font-mono-code rounded-md bg-white p-4 text-[#111] shadow-md transition-all ${
                width === "58mm" ? "w-[235px] text-[10px]" : "w-[305px] text-[11px]"
              }`}
            >
              <div className="text-center">
                <p className="text-xs font-bold uppercase">{data.organizationName}</p>
                <p className="text-[10px] opacity-80">{data.organizationAddress}</p>
                <p className="text-[10px] opacity-80">Tél : {data.organizationPhone}</p>
              </div>

              <div className="my-2 border-t border-dashed border-[#444]" />
              <p className="text-center font-bold">{docTitle}</p>
              <div className="mt-1 space-y-0.5">
                <div className="flex justify-between">
                  <span>Réf :</span>
                  <strong>{data.reference}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Date :</span>
                  <span>{data.dateTime}</span>
                </div>
                {data.customerName && (
                  <div className="flex justify-between gap-2">
                    <span>Client :</span>
                    <span className="truncate text-right font-semibold">{data.customerName}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Agent :</span>
                  <span>{data.actorName}</span>
                </div>
              </div>

              <div className="my-2 border-t border-dashed border-[#444]" />
              <div className="space-y-1">
                {data.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between gap-2">
                    <span className="flex-1">
                      {item.qty}× {item.name}
                    </span>
                    <span className="shrink-0 font-semibold">
                      {formatMoney(item.qty * item.unitPrice, data.currency)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="my-2 border-t border-dashed border-[#444]" />
              <div className="flex justify-between text-xs font-bold">
                <span>TOTAL</span>
                <span>{formatMoney(data.totalAmount, data.currency)}</span>
              </div>

              {typeof data.paidAmount === "number" && data.paidAmount > 0 && (
                <div className="mt-0.5 flex justify-between">
                  <span>Versé :</span>
                  <span>{formatMoney(data.paidAmount, data.currency)}</span>
                </div>
              )}
              {typeof data.balanceDue === "number" && data.balanceDue > 0 && (
                <div className="mt-0.5 flex justify-between font-bold">
                  <span>Reste dû :</span>
                  <span>{formatMoney(data.balanceDue, data.currency)}</span>
                </div>
              )}
              {typeof data.changeDue === "number" && data.changeDue > 0 && (
                <div className="mt-0.5 flex justify-between">
                  <span>Monnaie :</span>
                  <span>{formatMoney(data.changeDue, data.currency)}</span>
                </div>
              )}
              {data.paymentMethod && (
                <div className="mt-0.5 flex justify-between">
                  <span>Mode :</span>
                  <span>{PAYMENT_LABELS[data.paymentMethod]}</span>
                </div>
              )}
              {data.paymentRef && (
                <div className="mt-0.5 flex justify-between">
                  <span>Tx :</span>
                  <span>{data.paymentRef}</span>
                </div>
              )}
              {data.notes && (
                <p className="mt-1.5 text-[10px] italic opacity-85">Note : {data.notes}</p>
              )}

              {data.signatureDataUrl && (
                <div className="mt-2.5 border-t border-dashed border-[#444] pt-2 text-center">
                  <p className="text-[9px] font-bold uppercase">Preuve de remise signée</p>
                  <img
                    src={data.signatureDataUrl}
                    alt="Signature client"
                    className="mx-auto my-1 max-h-14 object-contain"
                  />
                  <p className="text-[9px]">
                    {data.signedBy} · {data.signedAt}
                  </p>
                </div>
              )}

              <div className="my-2 border-t border-dashed border-[#444]" />
              <p className="text-center text-[10px]">Merci pour votre confiance · D-lices</p>
            </div>
          </div>

          {/* Contrôles Format 58/80mm + Actions Impression & WhatsApp */}
          <div className="flex flex-col justify-between space-y-4 md:col-span-5">
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#6C594E]">
                  Largeur papier thermique
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(["58mm", "80mm"] as ThermalWidth[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWidth(w)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        width === w
                          ? "border-[#C07324] bg-[#FDF3E4] text-[#241813]"
                          : "border-[#E8DFD3] bg-white text-[#6C594E]"
                      }`}
                    >
                      Rouleau {w}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => printThermalReceipt(data, width)}
                className="btn-primary flex w-full items-center justify-center gap-2 py-3 text-xs"
              >
                <Printer className="h-4 w-4" />
                Imprimer Ticket Thermique ({width})
              </button>

              <div className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] p-3.5 space-y-2.5">
                <label className="block text-xs font-semibold text-[#241813]">
                  Envoi direct par WhatsApp
                </label>
                <input
                  type="tel"
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  placeholder="Ex: +225 07 84 21 90 12"
                  className="input-warm w-full px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25694A] py-2.5 text-xs font-semibold text-white transition hover:bg-[#1E563C]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Envoyer le reçu sur WhatsApp
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="btn-secondary flex w-full items-center justify-center gap-1.5 py-2.5 text-xs"
            >
              {copied ? <Check className="h-4 w-4 text-[#25694A]" /> : <Copy className="h-4 w-4" />}
              {copied ? "Texte copié !" : "Copier le reçu en texte"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
