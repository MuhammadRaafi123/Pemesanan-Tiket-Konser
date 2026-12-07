"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Script from "next/script";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { fetchOrderById } from "@/features/orders/api";
import { createMidtransCheckout, syncMidtransPayment } from "@/features/payments/api";
import { isOrderExpired, type Order } from "@/features/orders/types";
import { formatCurrency } from "@/lib/format";
import { getApiErrorMessage } from "@/lib/apiError";
import { useToast } from "@/components/shared/ToastProvider";

export default function PaymentPage() {
  const params = useParams();
  const orderId = String(params.orderId ?? "");
  const { error } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(Boolean(params.orderId));
  const [preparingCheckout, setPreparingCheckout] = useState(false);
  const currentOrderId = order?.id;
  const currentOrderStatus = order?.status;
  const currentPaymentMethod = order?.payment?.payment_method;

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    fetchOrderById(orderId)
      .then((nextOrder) => {
        if (!active) return;
        setOrder(nextOrder);
      })
      .catch((requestError: unknown) => {
        if (active) error(getApiErrorMessage(requestError, "Detail pesanan gagal dimuat."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [error, orderId]);

  // Sync with Midtrans after Snap returns; webhook remains the independent fallback.
  useEffect(() => {
    if (!currentOrderId || currentOrderStatus !== "pending" || currentPaymentMethod !== "midtrans_snap") return;
    const refresh = () => {
      void syncMidtransPayment(currentOrderId)
        .catch(() => undefined)
        .finally(() => {
          void fetchOrderById(currentOrderId).then((latestOrder) => {
            if (latestOrder) setOrder(latestOrder);
          }).catch(() => undefined);
        });
    };
    refresh();
    const refreshInterval = window.setInterval(() => {
      refresh();
    }, 4000);
    return () => window.clearInterval(refreshInterval);
  }, [currentOrderId, currentOrderStatus, currentPaymentMethod]);

  const startPayment = async () => {
    if (!order) return;
    setPreparingCheckout(true);
    try {
      const result = await createMidtransCheckout(order.id);
      const snapWindow = window as Window & { snap?: { pay: (token: string, options?: { onSuccess?: () => void; onPending?: () => void; onClose?: () => void }) => void } };
      if (snapWindow.snap) snapWindow.snap.pay(result.token, {
        onSuccess: () => { void syncMidtransPayment(order.id).catch(() => undefined).finally(() => { void fetchOrderById(order.id).then(setOrder).catch(() => undefined); }); },
        onPending: () => { void syncMidtransPayment(order.id).catch(() => undefined).finally(() => { void fetchOrderById(order.id).then(setOrder).catch(() => undefined); }); },
        onClose: () => { void fetchOrderById(order.id).then(setOrder); },
      });
      else window.location.assign(result.redirect_url);
    } catch (requestError: unknown) {
      error(getApiErrorMessage(requestError, "Checkout Midtrans gagal dibuat."));
    } finally {
      setPreparingCheckout(false);
    }
  };

  if (loading || !order) {
    return (
      <div className="payment-page flex min-h-screen flex-col bg-[#f5f2ff] text-[#211a39]">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-5 pb-24 pt-28">
          <div className="flex flex-col items-center gap-4 text-center"><span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f1edff] text-[#7048e8]">{loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Ticket className="h-6 w-6" />}</span><p className="text-sm font-semibold text-[#51486c]">{loading ? "Memuat pembayaran..." : "Pesanan tidak ditemukan."}</p></div>
        </main>
        <Footer /><MobileNav />
      </div>
    );
  }

  const expired = isOrderExpired(order);
  const pending = order.status === "pending" && !expired;
  const canPay = pending && !order.payment;

  return (
    <div className="payment-page min-h-screen overflow-hidden bg-[#f5f2ff] text-[#211a39]">
      <Script src={process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true" ? "https://app.midtrans.com/snap/snap.js" : "https://app.sandbox.midtrans.com/snap/snap.js"} data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY} strategy="afterInteractive" />
      <Navbar />
      <main className="relative mx-auto w-full max-w-7xl px-4 pb-28 pt-24 sm:px-8 sm:pt-32 lg:px-10">
        <div className="pointer-events-none absolute -right-24 top-20 h-80 w-80 rounded-full bg-[#d9ceff]/40 blur-3xl" />
        <Link href="/orders" className="relative inline-flex items-center gap-2 rounded-full border border-[#e9e3f6] bg-white/80 px-4 py-2.5 text-xs font-bold text-[#817994] shadow-sm transition hover:border-[#c9b8f3] hover:text-[#7048e8]"><ArrowLeft className="h-4 w-4" /> Riwayat pesanan</Link>

        <header className="relative mt-6 flex flex-col gap-5 rounded-[28px] border border-white/80 bg-white/65 p-5 shadow-[0_18px_60px_-48px_rgba(67,45,126,.35)] sm:flex-row sm:items-end sm:justify-between sm:p-7">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#7048e8]">Langkah terakhir</p>
            <h1 className="mt-2 font-display text-3xl tracking-[-.045em] sm:text-4xl">Selesaikan pembayaran</h1>
            <p className="mt-2 text-sm text-[#817994]">Pesanan <span className="font-bold text-[#51486c]">#{order.order_code}</span></p>
          </div>
          <div className={`inline-flex items-center gap-2 self-start rounded-full border px-4 py-2 text-xs font-bold sm:self-auto ${pending ? "border-[#f5dcb3] bg-[#fff8e9] text-[#9b671b]" : order.status === "paid" ? "border-[#b9e7ca] bg-[#effbf3] text-[#21864b]" : "border-[#e4def5] bg-white text-[#817994]"}`}>
            {order.status === "paid" ? <CheckCircle2 className="h-4 w-4" /> : <Clock3 className="h-4 w-4" />}
            {pending ? "Menunggu pembayaran" : expired ? "Pesanan hangus" : order.status === "paid" ? "Pembayaran lunas" : `Status: ${order.status}`}
          </div>
        </header>

        <div className="relative mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(360px,.92fr)] lg:gap-7">
          <div className="space-y-5">
            <section className="overflow-hidden rounded-[28px] border border-white bg-white p-5 shadow-[0_18px_60px_-44px_rgba(67,45,126,.3)] sm:p-7">
              <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#817994]">Detail tagihan</p>
              <div className="mt-4 flex items-start gap-3 rounded-2xl bg-[#faf9fe] p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f0ebff] text-[#7048e8]"><Ticket className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold text-[#211a39]">{order.events?.title ?? "Tiket konser"}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#817994]"><MapPin className="h-3.5 w-3.5 text-[#7048e8]" />{order.events?.location ?? "Lokasi konser"}</p>
                </div>
              </div>
              <div className="mt-4 divide-y divide-[#eeeaf6] rounded-2xl border border-[#eeeaf6] px-4">
                {(order.order_items || []).map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                    <span className="min-w-0 text-[#51486c]"><span className="block truncate font-bold">{item.ticket_categories?.category_name || "Tiket konser"}</span><span className="mt-1 block text-[#817994]">{item.qty} × {formatCurrency(item.ticket_categories?.price ?? item.subtotal / item.qty)}</span></span>
                    <span className="shrink-0 font-semibold text-[#51486c]">{formatCurrency(item.subtotal)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-[#f5f1ff] p-4 sm:p-5">
                <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#817994]">Total pembayaran</p><p className="mt-1 font-display text-3xl text-[#7048e8]">{formatCurrency(order.total)}</p></div>
                <span className="pb-1 text-right text-[10px] font-semibold leading-4 text-[#817994]">Biaya tambahan: Rp0</span>
              </div>
              {order.expires_at && pending && <p className="mt-4 flex items-center gap-2 text-xs text-[#817994]"><Clock3 className="h-3.5 w-3.5 text-[#e39b3d]" />Bayar sebelum {order.expires_at}.</p>}
            </section>

            {order.status === "paid" && order.qr_code ? (
              <section className="rounded-[26px] border border-[#c9edd4] bg-[#f2fcf5] p-5 shadow-[0_20px_60px_-46px_rgba(33,134,75,.35)] sm:p-7">
                <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#dff6e6] text-[#21864b]"><CheckCircle2 className="h-5 w-5" /></div><div><h2 className="font-bold text-[#205c38]">Tiketmu aktif</h2><p className="text-xs text-[#5c8a6b]">Tunjukkan QR ini saat masuk venue.</p></div></div>
                <div className="mx-auto mt-5 w-fit rounded-2xl border border-[#d7ebdd] bg-white p-3"><img src={order.qr_code} alt="QR tiket konser" width={190} height={190} /></div>
                <Link href="/tickets" className="mx-auto mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#51486c] hover:text-[#155c30]">Buka tiket saya <ArrowRight className="h-3.5 w-3.5" /></Link>
              </section>
            ) : null}

          </div>
          {canPay ? (
            <aside className="space-y-5 rounded-[28px] border border-white bg-white p-5 shadow-[0_18px_60px_-44px_rgba(67,45,126,.3)] sm:p-7 lg:sticky lg:top-24">
              <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#7048e8]">Midtrans Snap</p><h2 className="mt-1 text-xl font-bold">Pilih pembayaran</h2><p className="mt-2 text-xs leading-5 text-[#817994]">Bayar dengan metode yang tersedia di halaman checkout Midtrans.</p></div>
              <div className="rounded-xl border border-[#eeeaf6] bg-[#f8f6ff] p-4 text-xs leading-5 text-[#51486c]">Pembayaran diproses aman oleh Midtrans. Tiket aktif otomatis setelah pembayaran terverifikasi.</div>
              <button type="button" disabled={preparingCheckout} onClick={() => void startPayment()} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#7048e8] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#5c36d2] disabled:cursor-wait disabled:opacity-60">{preparingCheckout ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}{preparingCheckout ? "Menyiapkan checkout..." : "Bayar dengan Midtrans"}</button>
            </aside>
          ) : order.payment && pending ? (
            <aside className="rounded-[30px] border border-[#f1dfbd] bg-[#fff9eb] p-6 text-sm text-[#8b672b]"><Clock3 className="mb-3 h-5 w-5" /><p className="font-bold">Menunggu pembayaran</p><p className="mt-1 text-xs leading-5">Status transaksi: {order.payment.status}. Halaman akan diperbarui setelah Midtrans mengonfirmasi pembayaran.</p><Link href="/orders" className="mt-4 inline-flex items-center gap-2 text-xs font-bold hover:underline">Lihat pesanan <ArrowRight className="h-3.5 w-3.5" /></Link></aside>
          ) : null}
        </div>
      </main>
      <Footer />
      <MobileNav />
    </div>
  );
}
