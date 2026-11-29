"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Eraser, PenTool, X } from "lucide-react";

interface SignaturePadModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  defaultSignerName?: string;
  defaultAmountCollected?: number;
  maxAmount?: number;
  onClose: () => void;
  onConfirm: (payload: {
    signatureDataUrl: string;
    signedBy: string;
    amountCollected: number;
  }) => void;
}

export default function SignaturePadModal({
  open,
  title,
  subtitle,
  defaultSignerName = "",
  defaultAmountCollected = 0,
  onClose,
  onConfirm,
}: SignaturePadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [signerName, setSignerName] = useState(defaultSignerName);
  const [amountCollected, setAmountCollected] = useState(String(defaultAmountCollected));

  useEffect(() => {
    if (!open) return;
    setSignerName(defaultSignerName);
    setAmountCollected(String(defaultAmountCollected));
    setHasStroke(false);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = 440;
    const height = 190;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#221611";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [open, defaultSignerName, defaultAmountCollected]);

  if (!open) return null;

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = 440 / rect.width;
    const scaleY = 190 / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setHasStroke(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 440, 190);
    setHasStroke(false);
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    const dataUrl = canvas.toDataURL("image/png");
    onConfirm({
      signatureDataUrl: dataUrl,
      signedBy: signerName.trim() || "Réceptionnaire",
      amountCollected: Math.max(0, Number(amountCollected) || 0),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A110D]/75 p-4 backdrop-blur-sm">
      <form onSubmit={handleConfirm} className="bakery-card relative w-full max-w-lg p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#6C594E] hover:bg-[#F2EBE0]"
          aria-label="Fermer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#221611] text-[#F2C382]">
            <PenTool className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[#241813]">{title}</h2>
            {subtitle && <p className="text-xs text-[#6C594E]">{subtitle}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">Nom du réceptionnaire</label>
            <input
              type="text"
              required
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder="Gérant kiosque ou client"
              className="input-warm mt-1 w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#6C594E]">
              Montant encaissé à la livraison (FCFA)
            </label>
            <input
              type="number"
              min="0"
              value={amountCollected}
              onChange={(e) => setAmountCollected(e.target.value)}
              className="input-warm mt-1 w-full px-3 py-2 text-xs font-semibold"
            />
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#6C594E]">
              Signature tactile au doigt / stylet / souris
            </span>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 font-medium text-[#A64123] hover:underline"
            >
              <Eraser className="h-3.5 w-3.5" /> Effacer
            </button>
          </div>
          <div className="overflow-hidden rounded-2xl border-2 border-dashed border-[#D7C9B8] bg-white">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              style={{ touchAction: "none" }}
              className="h-44 w-full cursor-crosshair bg-white"
            />
          </div>
          {!hasStroke && (
            <p className="mt-1 text-[11px] text-[#8F7C70]">
              Faites signer dans le cadre blanc ci-dessus pour valider la preuve de livraison.
            </p>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary px-4 py-2 text-xs">
            Annuler
          </button>
          <button
            type="submit"
            disabled={!hasStroke}
            className="btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs disabled:opacity-40"
          >
            <CheckCircle2 className="h-4 w-4" />
            Valider Signature &amp; Livraison
          </button>
        </div>
      </form>
    </div>
  );
}
