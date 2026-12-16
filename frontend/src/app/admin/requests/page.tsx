"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ClipboardCheck, LoaderCircle, MapPin, Mic2, Music2, RefreshCw, X } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/axios";
import { useToast } from "@/components/shared/ToastProvider";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatEventDate } from "@/lib/format";
import { resolveMediaUrl } from "@/lib/media";
import { adminQueryKeys, fetchAdminArtistsList } from "@/features/admin/queries";
import type { ApiResponse } from "@/types/api";

type RequestStatus = "pending" | "approved" | "rejected";
type CatalogRequest = {
  id: number;
  request_type: "artist" | "event";
  requested_data: {
    name?: string;
    description?: string;
    title?: string;
    location?: string;
    event_date?: string;
    performances?: { artist_id: number; start_time?: string | null; end_time?: string | null; sort_order: number }[];
  };
  attachment_path: string | null;
  status: RequestStatus;
  created_at: string;
  reviewer_note: string | null;
  submitter?: { id: number; name: string; email: string } | null;
};

const statusStyle: Record<RequestStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-rose-200 bg-rose-50 text-rose-700",
};

const statusLabel: Record<RequestStatus, string> = {
  pending: "Menunggu persetujuan",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export default function AdminRequestsPage() {
  const { success, error } = useToast();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<RequestStatus | "all">("pending");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const requestsQuery = useQuery({
    queryKey: ["admin", "catalog-requests"],
    queryFn: async () => {
      const response = await api.get<ApiResponse<CatalogRequest[]>>("/catalog-requests");
      return response.data.data ?? [];
    },
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
  const artistsQuery = useQuery({
    queryKey: adminQueryKeys.artists,
    queryFn: fetchAdminArtistsList,
    staleTime: 60_000,
  });
  const requests = useMemo(() => requestsQuery.data ?? [], [requestsQuery.data]);
  const artists = useMemo(() => artistsQuery.data ?? [], [artistsQuery.data]);
  const filteredRequests = useMemo(
    () => filter === "all" ? requests : requests.filter((request) => request.status === filter),
    [filter, requests],
  );
  const pendingCount = requests.filter((request) => request.status === "pending").length;

  useEffect(() => {
    if (requestsQuery.error) error(getApiErrorMessage(requestsQuery.error, "Permintaan staff gagal dimuat."));
  }, [error, requestsQuery.error]);

  const reviewRequest = async (request: CatalogRequest, decision: "approved" | "rejected") => {
    setReviewingId(request.id);
    try {
      await api.patch(`/catalog-requests/${request.id}/review`, {
        decision,
        note: notes[request.id]?.trim() || undefined,
      });
      success(decision === "approved" ? "Permintaan disetujui dan ditambahkan ke katalog." : "Permintaan ditolak.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "catalog-requests"] }),
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.root }),
      ]);
    } catch (reviewError) {
      error(getApiErrorMessage(reviewError, "Permintaan tidak dapat diproses."));
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="min-h-full bg-[#f7f8ff] px-4 py-7 text-[#202b5c] sm:px-7 sm:py-9 xl:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col justify-between gap-4 border-b border-[#e3e7f4] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#665bd1]"><ClipboardCheck className="h-4 w-4" />Review katalog</p>
            <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">Permintaan Staff</h1>
            <p className="mt-2 text-sm text-[#687395]">Tinjau penambahan artis dan event sebelum ditampilkan ke pelanggan.</p>
          </div>
          <button type="button" onClick={() => void requestsQuery.refetch()} disabled={requestsQuery.isFetching} className="inline-flex h-10 items-center gap-2 self-start rounded-xl border border-[#dce2f3] bg-white px-3.5 text-xs font-bold text-[#555bc3] shadow-sm transition hover:bg-[#f4f5ff] disabled:opacity-50 sm:self-auto">
            <RefreshCw className={`h-3.5 w-3.5 ${requestsQuery.isFetching ? "animate-spin" : ""}`} />Muat ulang
          </button>
        </header>

        <section className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e0e5f5] bg-white p-4 shadow-[0_8px_26px_rgba(50,65,120,0.05)]">
          <div><p className="text-[10px] font-bold uppercase tracking-wider text-[#7781a1]">Perlu ditinjau</p><p className="mt-1 text-2xl font-extrabold text-[#554fc4]">{pendingCount}</p></div>
          <div className="flex gap-1 rounded-xl bg-[#f2f4fc] p-1">
            {([ ["pending", "Menunggu"], ["approved", "Disetujui"], ["rejected", "Ditolak"], ["all", "Semua"] ] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-lg px-3 py-2 text-[11px] font-bold transition ${filter === value ? "bg-white text-[#514dc2] shadow-sm" : "text-[#7781a1] hover:text-[#3c4774]"}`}>{label}</button>)}
          </div>
        </section>

        {requestsQuery.isPending ? <div className="mt-8 flex min-h-48 items-center justify-center gap-3 text-sm text-[#687395]"><LoaderCircle className="h-5 w-5 animate-spin text-[#665bd1]" />Memuat permintaan...</div>
          : filteredRequests.length === 0 ? <section className="mt-5 flex min-h-64 flex-col items-center justify-center rounded-2xl border border-[#e0e5f5] bg-white px-6 text-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eef0ff] text-[#665bd1]"><ClipboardCheck className="h-5 w-5" /></span><h2 className="mt-4 font-bold">Tidak ada permintaan {filter === "pending" ? "yang menunggu" : "untuk ditampilkan"}</h2><p className="mt-1 text-xs text-[#7781a1]">Permintaan baru dari staff akan muncul di sini.</p></section>
            : <div className="mt-5 space-y-4">{filteredRequests.map((request) => {
              const data = request.requested_data;
              const isEvent = request.request_type === "event";
              const isReviewing = reviewingId === request.id;
              const artistNames = (data.performances ?? []).map((performance) => artists.find((artist) => String(artist.id) === String(performance.artist_id))?.name || `Artis #${performance.artist_id}`);
              return <article key={request.id} className="overflow-hidden rounded-[22px] border border-[#e0e5f5] bg-white shadow-[0_10px_32px_rgba(50,65,120,0.06)]">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
                  {request.attachment_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={resolveMediaUrl(request.attachment_path)} alt="" className={`shrink-0 rounded-2xl border border-[#e7ebf7] object-cover ${isEvent ? "h-36 w-24" : "h-24 w-24"}`} />
                  ) : <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#eaf0ff] to-[#f2eaff] text-[#665bd1]">{isEvent ? <Music2 className="h-7 w-7" /> : <Mic2 className="h-7 w-7" />}</span>}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#eef0ff] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-[#5654c5]">{isEvent ? "Event baru" : "Artis baru"}</span><span className={`rounded-full border px-2.5 py-1 text-[9px] font-bold ${statusStyle[request.status]}`}>{statusLabel[request.status]}</span><span className="text-[10px] text-[#8790aa]">#{request.id}</span></div>
                    <h2 className="mt-2 text-lg font-extrabold text-[#202b5c]">{isEvent ? data.title : data.name}</h2>
                    <p className="mt-1 text-xs text-[#687395]">Diajukan {request.submitter?.name || "Staff"}{request.submitter?.email ? ` · ${request.submitter.email}` : ""} · {formatEventDate(request.created_at, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                    {isEvent && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#536080]"><span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-[#685bd0]" />{data.location}</span>{data.event_date && <span>{formatEventDate(data.event_date, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>}</div>}
                    {isEvent && artistNames.length > 0 && <p className="mt-2 text-xs text-[#536080]">Lineup: {artistNames.join(", ")}</p>}
                    <p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-[#56617f]">{data.description || "Belum ada deskripsi."}</p>
                    {request.status === "rejected" && request.reviewer_note && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">Catatan admin: {request.reviewer_note}</p>}
                  </div>
                </div>
                {request.status === "pending" && <div className="border-t border-[#e9edf7] bg-[#fafbff] p-4 sm:px-5">
                  <label className="block text-[10px] font-bold text-[#687395]">Catatan review <span className="font-normal">(opsional)</span><textarea rows={2} maxLength={1000} value={notes[request.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [request.id]: event.target.value }))} placeholder="Tulis alasan atau arahan jika diperlukan..." className="mt-1.5 w-full resize-y rounded-xl border border-[#dfe5f3] bg-white px-3 py-2.5 text-xs text-[#28345d] outline-none placeholder:text-[#9aa3bb] focus:border-[#8281dc]" /></label>
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <button type="button" onClick={() => void reviewRequest(request, "rejected")} disabled={isReviewing} className="inline-flex h-10 items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 text-xs font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50">{isReviewing ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}Tolak</button>
                    <button type="button" onClick={() => void reviewRequest(request, "approved")} disabled={isReviewing} className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#4f66d8] to-[#7959d9] px-4 text-xs font-bold text-white shadow-sm transition hover:brightness-105 disabled:opacity-50">{isReviewing ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}Setujui & tambahkan</button>
                  </div>
                </div>}
              </article>;
            })}</div>}
      </div>
    </div>
  );
}
