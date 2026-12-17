"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { LoaderCircle, Mic2, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import api from "@/lib/axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Artist } from "@/features/artists/types";
import { useToast } from "@/components/shared/ToastProvider";
import { getApiErrorMessage } from "@/lib/apiError";
import { resolveMediaUrl } from "@/lib/media";
import { adminQueryDefaults, adminQueryKeys, fetchAdminArtistsList } from "@/features/admin/queries";
import { useAuthStore } from "@/stores/authStore";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

export default function AdminArtistsPage() {
  const { success, error } = useToast();
  const isStaff = useAuthStore((state) => state.user?.role === "staff");
  const queryClient = useQueryClient();
  const artistsQuery = useQuery({
    ...adminQueryDefaults,
    queryKey: adminQueryKeys.artists,
    queryFn: fetchAdminArtistsList,
  });
  const artists = useMemo(() => artistsQuery.data ?? [], [artistsQuery.data]);
  const loading = artistsQuery.isPending;
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [artistEdit, setArtistEdit] = useState<Artist | null>(null);
  const [artistToDelete, setArtistToDelete] = useState<Artist | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);

  useEffect(() => {
    if (artistsQuery.error) {
      error(getApiErrorMessage(artistsQuery.error, "Data artis tidak dapat dimuat."));
    }
  }, [artistsQuery.error, error]);

  const filteredArtists = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id");
    if (!query) return artists;
    return artists.filter((artist) =>
      [artist.name, artist.description, artist.genre, artist.country]
        .filter(Boolean)
        .some((value) => value!.toLocaleLowerCase("id").includes(query)),
    );
  }, [artists, search]);

  const resetForm = () => {
    setArtistEdit(null);
    setName("");
    setDescription("");
    setGenre("");
    setPhoto(null);
  };

  const openCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEdit = (artist: Artist) => {
    setArtistEdit(artist);
    setName(artist.name);
    setDescription(artist.description ?? "");
    setGenre(artist.genre ?? "");
    setPhoto(null);
    setDialogOpen(true);
  };

  const submitArtist = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const body = new FormData();
      body.append("name", name.trim());
      body.append("description", description.trim());
      body.append("genre", genre.trim());
      if (photo) body.append("photo", photo);

      if (artistEdit) {
        await api.put(`/artists/${artistEdit.id}`, body);
        success("Data artis berhasil diperbarui.");
      } else if (isStaff) {
        await api.post("/catalog-requests/artists", body);
        success("Permintaan penambahan artis sudah dikirim ke admin.");
      } else {
        await api.post("/artists", body);
        success("Artis berhasil ditambahkan.");
      }

      setDialogOpen(false);
      resetForm();
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.root });
    } catch (err) {
      error(getApiErrorMessage(err, "Data artis gagal disimpan."));
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteArtist = async () => {
    if (!artistToDelete) return;
    setSaving(true);
    try {
      await api.delete(`/artists/${artistToDelete.id}`);
      success("Artis berhasil dihapus.");
      setArtistToDelete(null);
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.root });
    } catch (err) {
      error(getApiErrorMessage(err, "Artis gagal dihapus."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col justify-between gap-5 border-b border-[#e7e9f4] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#6262d8]">
              Admin · Katalog artis
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#252a54] sm:text-3xl">
              Kelola Artis
            </h1>
            <p className="mt-1 text-sm text-[#9299b2]">
              {isStaff ? "Ajukan profil artis baru untuk ditinjau admin." : "Tambahkan profil artis yang tampil pada katalog konser."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void artistsQuery.refetch()} disabled={artistsQuery.isFetching} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e4e7f2] bg-white px-3.5 text-xs font-bold text-[#6262d8] disabled:opacity-50">
              <RefreshCw className={`h-3.5 w-3.5 ${artistsQuery.isFetching ? "animate-spin" : ""}`} />
              Muat ulang
            </button>
            <button type="button" onClick={openCreate} className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#4f46e5] to-[#7c3aed] px-4 text-xs font-bold text-white shadow-[0_10px_24px_rgba(99,102,241,0.18)]">
              <Plus className="h-4 w-4" />
              {isStaff ? "Ajukan artis" : "Tambah artis"}
            </button>
          </div>
        </header>

        <section className="mt-6 rounded-2xl border border-[#e7e9f4] bg-white p-4 shadow-[0_8px_28px_rgba(67,78,140,0.045)] sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#969db5]" />
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau genre artis..." className="h-11 w-full rounded-xl border border-[#e3e6f1] bg-[#fbfcff] pl-9 pr-3 text-sm text-[#252a54] outline-none focus:border-[#6366f1]" />
            </div>
            <p className="text-xs font-semibold text-[#9299b2]">{filteredArtists.length} dari {artists.length} artis</p>
          </div>
        </section>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#9299b2]">
            <LoaderCircle className="h-5 w-5 animate-spin text-[#6262d8]" />
            Memuat data artis...
          </div>
        ) : filteredArtists.length === 0 ? (
          <div className="mt-6 flex min-h-64 flex-col items-center justify-center rounded-2xl border border-[#e7e9f4] bg-white px-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f2f1ff] text-[#6262d8]">
              <Mic2 className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-bold text-[#252a54]">{artists.length === 0 ? "Belum ada artis" : "Artis tidak ditemukan"}</h2>
            <p className="mt-1 text-xs text-[#9299b2]">{artists.length === 0 ? "Tambahkan artis pertama untuk mengisi katalog." : "Coba kata kunci pencarian yang lain."}</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredArtists.map((artist) => (
              <article key={artist.id} className="overflow-hidden rounded-2xl border border-[#e7e9f4] bg-white shadow-[0_8px_28px_rgba(67,78,140,0.045)]">
                <div className="flex items-center gap-4 p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={resolveMediaUrl(artist.photo)} alt={artist.name} className="h-20 w-20 rounded-2xl border border-[#eceef6] object-cover" />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-bold text-[#252a54]">{artist.name}</h2>
                    <p className="mt-1 truncate text-xs font-semibold text-[#6262d8]">{artist.genre || "Genre belum diatur"}</p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#9299b2]">{artist.description || "Belum ada deskripsi."}</p>
                  </div>
                </div>
                {!isStaff && <div className="flex items-center justify-end gap-1 border-t border-[#edf0f7] px-3 py-2">
                  <button type="button" onClick={() => openEdit(artist)} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-bold text-[#6262d8] hover:bg-[#f2f1ff]">
                    <Pencil className="h-3.5 w-3.5" />Edit
                  </button>
                  <button type="button" onClick={() => setArtistToDelete(artist)} disabled={saving} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-bold text-rose-500 hover:bg-rose-50 disabled:opacity-50">
                    <Trash2 className="h-3.5 w-3.5" />Hapus
                  </button>
                </div>}
              </article>
            ))}
          </div>
        )}
      </div>

      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#252a54]/25 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-2xl border border-[#e7e9f4] bg-white shadow-[0_25px_70px_rgba(37,42,84,0.18)]">
            <div className="flex items-center justify-between border-b border-[#edf0f7] px-5 py-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6262d8]">Katalog artis</p>
                <h2 className="mt-1 text-lg font-bold text-[#252a54]">{artistEdit ? "Edit artis" : isStaff ? "Ajukan artis baru" : "Tambah artis"}</h2>
              </div>
              <button type="button" onClick={() => setDialogOpen(false)} className="rounded-lg p-2 text-[#9299b2] hover:bg-[#f5f6ff]" aria-label="Tutup">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={submitArtist} className="space-y-4 p-5">
              <div>
                <label className="mb-2 block text-xs font-bold text-[#555d82]">Nama artis</label>
                <input required minLength={2} value={name} onChange={(event) => setName(event.target.value)} className="h-11 w-full rounded-xl border border-[#e3e6f1] bg-[#fbfcff] px-3 text-sm text-[#252a54] outline-none focus:border-[#6366f1]" />
              </div>
              <div>
                <label className="mb-2 block text-xs font-bold text-[#555d82]">Genre artis</label>
                <input maxLength={100} value={genre} onChange={(event) => setGenre(event.target.value)} placeholder="Contoh: Pop / Soul" className="h-11 w-full rounded-xl border border-[#e3e6f1] bg-[#fbfcff] px-3 text-sm text-[#252a54] outline-none focus:border-[#6366f1]" />
                <p className="mt-1.5 text-[11px] text-[#9299b2]">Genre ini dipakai untuk mengisi genre event dari lineup artis.</p>
              </div>
              <div>
                <label className="mb-2 block text-xs font-bold text-[#555d82]">Deskripsi</label>
                <textarea value={description} onChange={(event) => setDescription(event.target.value)} className="h-28 w-full resize-none rounded-xl border border-[#e3e6f1] bg-[#fbfcff] px-3 py-3 text-sm text-[#252a54] outline-none focus:border-[#6366f1]" />
              </div>
              <div>
                <label className="mb-2 block text-xs font-bold text-[#555d82]">Foto artis</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
                  className="block w-full rounded-xl border border-[#e3e6f1] bg-[#fbfcff] p-2 text-xs text-[#9299b2] file:mr-3 file:rounded-lg file:border-0 file:bg-[#f2f1ff] file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#6262d8]"
                />
                <p className="mt-1.5 text-[11px] text-[#9299b2]">
                  JPG, PNG, atau WEBP, maksimal 5 MB.
                </p>
              </div>
              <div className="flex justify-end gap-2 border-t border-[#edf0f7] pt-4">
                <button type="button" onClick={() => setDialogOpen(false)} className="h-10 rounded-xl border border-[#e4e7f2] px-4 text-xs font-bold text-[#9299b2]">Batal</button>
                <button type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#4f46e5] to-[#7c3aed] px-4 text-xs font-bold text-white disabled:opacity-50">
                  {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  {artistEdit ? "Simpan perubahan" : isStaff ? "Kirim permintaan" : "Tambah artis"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(artistToDelete)}
        onOpenChange={(open) => {
          if (!open && !saving) setArtistToDelete(null);
        }}
        title="Hapus artis?"
        description={
          artistToDelete
            ? `Artis "${artistToDelete.name}" akan dihapus dari katalog.`
            : ""
        }
        confirmLabel="Hapus artis"
        onConfirm={() => void confirmDeleteArtist()}
        isLoading={saving}
      />
    </div>
  );
}
