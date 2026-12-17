import supabase from "../config/supabase.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";

const getAttachmentPath = (requestType, file) => {
  if (!file) return null;
  return requestType === "artist"
    ? `/uploads/artists/${file.filename}`
    : `/uploads/posters/${file.filename}`;
};

const createRequest = async (req, res, next, requestType) => {
  try {
    const { data, error } = await supabase
      .from("catalog_change_requests")
      .insert({
        request_type: requestType,
        requested_data: req.validated.body,
        attachment_path: getAttachmentPath(requestType, req.file),
        submitted_by: req.user.id,
      })
      .select("id, request_type, status, created_at")
      .single();

    if (error) throw error;
    return successResponse(res, "Permintaan sudah dikirim ke admin untuk ditinjau.", data, 201);
  } catch (error) {
    next(error);
  }
};

export const submitArtistRequest = (req, res, next) =>
  createRequest(req, res, next, "artist");

export const submitEventRequest = (req, res, next) =>
  createRequest(req, res, next, "event");

export const getCatalogRequests = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("catalog_change_requests")
      .select(`
        *,
        submitter:users!catalog_change_requests_submitted_by_fkey(id, name, email),
        reviewer:users!catalog_change_requests_reviewed_by_fkey(id, name, email)
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return successResponse(res, "Daftar permintaan berhasil diambil.", data);
  } catch (error) {
    next(error);
  }
};

export const getMyCatalogRequests = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("catalog_change_requests")
      .select("id, request_type, requested_data, attachment_path, status, reviewer_note, created_at, reviewed_at")
      .eq("submitted_by", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return successResponse(res, "Permintaan Anda berhasil diambil.", data);
  } catch (error) {
    next(error);
  }
};

export const reviewCatalogRequest = async (req, res, next) => {
  try {
    const { decision, note } = req.validated.body;
    const { data, error } = await supabase.rpc("review_catalog_change_request", {
      p_request_id: Number(req.params.id),
      p_reviewed_by: req.user.id,
      p_decision: decision,
      p_reviewer_note: note || null,
    });

    if (error) {
      if (error.code === "P0002") return errorResponse(res, "Permintaan tidak ditemukan.", 404);
      if (error.code === "55000") return errorResponse(res, "Permintaan ini sudah ditinjau.", 409);
      if (error.code === "22023") return errorResponse(res, "Keputusan review tidak valid.", 400);
      throw error;
    }

    if (decision === "approved" && data?.created?.artist?.id) {
      const { error: artistError } = await supabase
        .from("artists")
        .update({ genre: data.request?.requested_data?.genre?.trim() || null })
        .eq("id", data.created.artist.id);
      if (artistError) throw artistError;
      data.created.artist.genre = data.request?.requested_data?.genre?.trim() || null;
    }

    if (decision === "approved" && data?.created?.event?.id) {
      const setlist = data.request?.requested_data?.setlist ?? [];
      const { error: setlistError } = await supabase
        .from("events")
        .update({ setlist, genre: data.request?.requested_data?.genre?.trim() || null })
        .eq("id", data.created.event.id);
      if (setlistError) throw setlistError;
      data.created.event.setlist = setlist;
    }

    const message = decision === "approved"
      ? "Permintaan disetujui dan data katalog berhasil dibuat."
      : "Permintaan ditolak.";
    return successResponse(res, message, data);
  } catch (error) {
    next(error);
  }
};
