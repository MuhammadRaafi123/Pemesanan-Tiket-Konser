"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  LoaderCircle,
  Maximize2,
  MapPin,
  Minimize2,
  QrCode,
  RefreshCw,
  ScanLine,
} from "lucide-react";
import type QrScannerType from "qr-scanner";
import api from "@/lib/axios";
import { getApiErrorMessage } from "@/lib/apiError";

type ScanResult = {
  order_code: string;
  checked_in_at: string;
  items: { name: string; quantity: number; event: string }[];
  event: { title?: string; event_date?: string; location?: string } | null;
};

export default function TicketScanPage() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [message, setMessage] = useState("");
  const [cameraError, setCameraError] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const scannerRef = useRef<QrScannerType | null>(null);

  const stopCamera = useCallback(() => {
    scannerRef.current?.destroy();
    scannerRef.current = null;
    setCameraActive(false);
  }, []);

  const verifyQr = useCallback(async (data: string) => {
    if (!data || busy) return;
    setBusy(true);
    setMessage("");
    setResult(null);
    try {
      const response = await api.post("/tickets/scan", { qr_data: data });
      setResult(response.data.data);
    } catch (error: unknown) {
      setMessage(getApiErrorMessage(error, "QR tiket gagal diperiksa."));
    } finally {
      setBusy(false);
    }
  }, [busy]);

  const startCamera = async () => {
    if (cameraStarting || scannerRef.current || busy) return;
    setCameraError("");
    setMessage("");
    setResult(null);
    setCameraStarting(true);
    try {
      if (!videoRef.current) return;
      const { default: QrScanner } = await import("qr-scanner");
      const scanner = new QrScanner(
        videoRef.current,
        (scanResult) => {
          scanner.destroy();
          scannerRef.current = null;
          setCameraActive(false);
          void verifyQr(scanResult.data);
        },
        {
          preferredCamera: "environment",
          maxScansPerSecond: 8,
          returnDetailedScanResult: true,
        },
      );
      scannerRef.current = scanner;
      await scanner.start();
      setCameraActive(true);
    } catch (cameraStartError) {
      stopCamera();
      const errorName = cameraStartError instanceof Error ? cameraStartError.name : "";
      setCameraError(!window.isSecureContext
        ? "Kamera memerlukan koneksi HTTPS atau localhost."
        : errorName === "NotAllowedError"
          ? "Akses kamera ditolak. Izinkan akses kamera di browser, lalu coba lagi."
          : "Kamera tidak dapat dibuka. Pastikan perangkat memiliki kamera dan kamera tidak sedang digunakan aplikasi lain.");
    } finally {
      setCameraStarting(false);
    }
  };

  useEffect(() => () => {
    scannerRef.current?.destroy();
    scannerRef.current = null;
  }, []);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stageRef.current?.requestFullscreen();
    } catch {
      setCameraError("Mode layar penuh tidak tersedia di browser ini.");
    }
  };

  const checkedInTime = result?.checked_in_at
    ? new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short", year: "numeric" }).format(new Date(result.checked_in_at))
    : "";

  return (
    <main className="min-h-full p-3 text-[#172554] sm:p-5">
      <section ref={stageRef} className={`relative isolate mx-auto flex w-full flex-col overflow-hidden border border-[#dce2f4] bg-[#f8f9ff] shadow-[0_24px_80px_rgba(45,55,120,0.14)] ${isFullscreen ? "h-[100dvh] min-h-0 w-screen max-w-none rounded-none border-0" : "h-[calc(100dvh-7rem)] min-h-[520px] max-w-5xl rounded-[26px]"}`}>
        <video ref={videoRef} muted playsInline className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${cameraActive ? "opacity-100" : "opacity-0"}`} />
        <div className="absolute inset-0 bg-gradient-to-b from-[#252c68]/20 via-transparent to-[#252c68]/20" />

        <header className="relative z-10 flex items-center justify-between gap-4 border-b border-[#dce5fb] bg-gradient-to-r from-[#edf3ff] via-white to-[#f4f0ff] px-4 py-3.5 sm:px-7 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c7d2fe] bg-[#eef2ff] text-[#4f46e5]"><ScanLine className="h-5 w-5" /></span>
            <div className="min-w-0"><p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#6366c9]">Tixora · Check-in</p><h1 className="mt-0.5 truncate text-base font-extrabold text-[#202b5c] sm:text-lg">Pemindai tiket</h1></div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider sm:px-3 ${cameraActive ? "border-emerald-200 bg-emerald-50 text-emerald-700" : cameraStarting ? "border-violet-200 bg-violet-50 text-violet-700" : "border-[#dce2f4] bg-[#f5f6ff] text-[#56618a]"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${cameraActive ? "animate-pulse bg-emerald-500" : cameraStarting ? "bg-violet-500" : "bg-[#818bb0]"}`} />{cameraActive ? "Kamera aktif" : cameraStarting ? "Menyiapkan" : "Siap scan"}
            </span>
            <button type="button" onClick={() => void toggleFullscreen()} aria-label={isFullscreen ? "Keluar dari layar penuh" : "Tampilkan layar penuh"} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dce2f4] bg-white text-[#515c91] transition hover:border-[#a5b4fc] hover:bg-[#f5f6ff] hover:text-[#5b4ed6]">
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <div className={`relative z-[1] flex min-h-0 flex-1 items-center justify-center px-4 py-8 ${cameraActive ? "bg-transparent" : "bg-[linear-gradient(180deg,#eaf1ff_0%,#ffffff_48%,#f0edff_100%)]"}`}>
          {!cameraActive && <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(129,140,248,0.14),transparent_48%)] px-6 text-center">
            <span className="flex h-[76px] w-[76px] items-center justify-center rounded-[24px] border border-[#c7d2fe] bg-gradient-to-br from-[#eef2ff] to-[#f3e8ff] text-[#5b4ed6] shadow-[0_12px_32px_rgba(99,102,241,0.14)]">
              {cameraStarting ? <LoaderCircle className="h-8 w-8 animate-spin" /> : <QrCode className="h-9 w-9" />}
            </span>
            <p className="mt-5 text-base font-extrabold text-[#202b5c] sm:text-lg">{cameraStarting ? "Menghubungkan kamera" : "Siap memindai tiket"}</p>
            <p className="mt-2 max-w-sm text-xs leading-5 text-[#626d95]">{cameraStarting ? "Izinkan akses kamera jika browser memintanya." : "Tekan tombol mulai, lalu arahkan QR tiket ke bingkai."}</p>
          </div>}
          {cameraActive && <div className="pointer-events-none relative aspect-square w-[min(52vw,40vh,320px)] rounded-[30px] border border-white/60 bg-white/[0.025] shadow-[0_0_0_999px_rgba(20,30,75,0.42),0_0_70px_rgba(129,140,248,0.3)]">
            <span className="absolute -left-px -top-px h-12 w-12 rounded-tl-[30px] border-l-[4px] border-t-[4px] border-[#4f46e5]" />
            <span className="absolute -right-px -top-px h-12 w-12 rounded-tr-[30px] border-r-[4px] border-t-[4px] border-[#7c3aed]" />
            <span className="absolute -bottom-px -left-px h-12 w-12 rounded-bl-[30px] border-b-[4px] border-l-[4px] border-[#7c3aed]" />
            <span className="absolute -bottom-px -right-px h-12 w-12 rounded-br-[30px] border-b-[4px] border-r-[4px] border-[#4f46e5]" />
            <span className="absolute left-[8%] right-[8%] top-1/2 h-0.5 animate-pulse bg-gradient-to-r from-transparent via-[#ddd6fe] to-transparent shadow-[0_0_16px_#8b5cf6]" />
          </div>}
          {busy && <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#172554]/45 backdrop-blur-sm"><div className="flex items-center gap-3 rounded-2xl border border-[#e1e7ff] bg-white px-5 py-4 text-[#202b5c] shadow-2xl"><LoaderCircle className="h-5 w-5 animate-spin text-[#6b5ce7]" /><span className="text-sm font-bold">Memvalidasi tiket...</span></div></div>}
        </div>

        <footer className="relative z-10 flex flex-col gap-3 border-t border-[#e2dcfb] bg-gradient-to-r from-white via-[#faf9ff] to-[#f0edff] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p aria-live="polite" className="text-xs font-semibold text-[#535f88]">{cameraActive ? "Arahkan QR tiket ke dalam bingkai." : "Gunakan kamera untuk memindai QR tiket masuk."}</p>
          {cameraActive
            ? <button type="button" onClick={stopCamera} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#d8def2] bg-white px-5 text-xs font-bold text-[#47527d] transition hover:border-[#a5b4fc] hover:bg-[#f5f6ff]"><CameraOff className="h-4 w-4" />Matikan kamera</button>
            : <button type="button" onClick={() => void startCamera()} disabled={busy || cameraStarting} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4f66d8] to-[#7959d9] px-6 text-xs font-extrabold text-white shadow-[0_8px_28px_rgba(99,102,241,0.25)] transition hover:from-[#435bd0] hover:to-[#6d4ecf] disabled:cursor-not-allowed disabled:opacity-55"><Camera className="h-4 w-4" />{cameraStarting ? "Menyiapkan kamera..." : result ? "Scan tiket berikutnya" : "Mulai scan"}</button>}
        </footer>

        {cameraError && <div role="alert" className="absolute bottom-20 left-4 right-4 z-20 mx-auto flex max-w-xl items-start gap-2.5 rounded-xl border border-[#c7d2fe] bg-white/95 p-3.5 text-xs font-semibold leading-5 text-[#3e4c83] shadow-xl backdrop-blur sm:bottom-20"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#6658d3]" />{cameraError}</div>}

        {message && <div role="alert" className="absolute left-4 right-4 top-20 z-20 mx-auto max-w-xl rounded-2xl border border-rose-200/30 bg-[#260f12]/95 p-4 text-center shadow-2xl backdrop-blur sm:top-24"><p className="text-sm font-extrabold text-rose-100">Tiket tidak dapat digunakan</p><p className="mt-1 text-xs leading-5 text-rose-100/85">{message}</p><button type="button" onClick={() => { setMessage(""); void startCamera(); }} className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg border border-rose-100/30 px-3 text-[11px] font-bold text-rose-50 transition hover:bg-white/10"><RefreshCw className="h-3.5 w-3.5" />Scan ulang</button></div>}

        {result && <div aria-live="polite" className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm sm:p-8">
          <section className="w-full max-w-lg overflow-hidden rounded-[24px] border border-[#d8def2] bg-white text-[#202b5c] shadow-[0_30px_100px_rgba(24,35,84,0.32)]">
            <div className="flex items-center gap-3 border-b border-[#e5e9f5] bg-gradient-to-r from-[#eef2ff] to-[#f5f3ff] p-5 sm:p-6"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e3e9ff] text-[#5c62d5]"><CheckCircle2 className="h-7 w-7" /></span><div><p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#555bc3]">Check-in berhasil</p><h2 className="mt-1 text-lg font-extrabold">Tiket valid</h2></div></div>
            <div className="space-y-4 p-5 sm:p-6">
              <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#717b9e]">Event</p><p className="mt-1 text-base font-extrabold">{result.event?.title || "Konser"}</p></div>
              <div className="grid grid-cols-2 gap-3"><div className="rounded-xl border border-[#e3e7f4] bg-[#f8f9ff] p-3"><p className="text-[9px] font-bold uppercase tracking-wider text-[#717b9e]">Kode order</p><p className="mt-1 break-all text-xs font-extrabold text-[#5c55c7]">{result.order_code}</p></div><div className="rounded-xl border border-[#e3e7f4] bg-[#f8f9ff] p-3"><p className="text-[9px] font-bold uppercase tracking-wider text-[#717b9e]">Waktu masuk</p><p className="mt-1 text-xs font-extrabold">{checkedInTime}</p></div></div>
              {result.event?.location && <p className="flex items-start gap-2 text-xs font-medium leading-5 text-[#4d587c]"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6658d3]" />{result.event.location}</p>}
              <div className="border-t border-[#e5e9f5] pt-3"><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#717b9e]">Tiket</p><ul className="space-y-2">{result.items.map((item, index) => <li key={`${item.name}-${index}`} className="flex items-center justify-between gap-3 text-xs"><span className="font-medium text-[#303a65]">{item.name}</span><span className="shrink-0 rounded-md bg-[#eef0fb] px-2 py-1 font-extrabold">× {item.quantity}</span></li>)}</ul></div>
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-[10px] font-semibold text-emerald-800"><Check className="h-3.5 w-3.5 shrink-0" />Tiket sudah tercatat masuk dan tidak bisa digunakan ulang.</div>
              <button type="button" onClick={() => { setResult(null); void startCamera(); }} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4f66d8] to-[#7959d9] text-xs font-extrabold text-white transition hover:from-[#435bd0] hover:to-[#6d4ecf]"><ScanLine className="h-4 w-4" />Scan tiket berikutnya</button>
            </div>
          </section>
        </div>}
      </section>
    </main>
  );
}
