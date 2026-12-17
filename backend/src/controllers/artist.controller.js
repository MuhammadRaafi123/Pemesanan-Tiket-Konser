import supabase from "../config/supabase.js";
import {
  successResponse,
  errorResponse,
} from "../utils/apiResponse.js";


export const getArtists = async (
  req,
  res,
  next
) => {
  try {
    const { data, error } =
      await supabase
        .from("artists")
        .select("*")
        .order("created_at", {
          ascending: false,
        });

    if (error) {
      throw error;
    }

    return successResponse(
      res,
      "Data artist berhasil diambil",
      data
    );
  } catch (error) {
    next(error);
  }
};


export const getArtistById = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;
    const normalizedId = String(id).trim();

    if (!/^\d+$/.test(normalizedId)) {
      return errorResponse(
        res,
        "Artist tidak ditemukan",
        404
      );
    }

    const { data, error } =
      await supabase
        .from("artists")
        .select("*")
        .eq("id", normalizedId)
        .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return errorResponse(
        res,
        "Artist tidak ditemukan",
        404
      );
    }

    return successResponse(
      res,
      "Detail artist berhasil diambil",
      data
    );
  } catch (error) {
    next(error);
  }
};


export const createArtist = async (
  req,
  res,
  next
) => {
  try {
    const {
      name,
      description,
      genre,
    } = req.validated.body;

    let photo = null;

    if (req.file) {
      photo = `/uploads/artists/${req.file.filename}`;
    }

    const { data, error } =
      await supabase
        .from("artists")
        .insert({
          name,
          description: description || null,
          genre: genre || null,
          photo,
        })
        .select()
        .single();

    if (error) {
      throw error;
    }

    return successResponse(
      res,
      "Artist berhasil ditambahkan",
      data,
      201
    );
  } catch (error) {
    next(error);
  }
};


export const updateArtist = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    const {
      name,
      description,
      genre,
    } = req.validated.body;

    const updateData = {};

    if (name !== undefined) {
      updateData.name = name;
    }

    if (description !== undefined) {
      updateData.description = description;
    }

    if (genre !== undefined) {
      updateData.genre = genre || null;
    }

    if (req.file) {
      updateData.photo =
        `/uploads/artists/${req.file.filename}`;
    }

    const { data, error } =
      await supabase
        .from("artists")
        .update(updateData)
        .eq("id", id)
        .select()
        .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return errorResponse(
        res,
        "Artist tidak ditemukan",
        404
      );
    }

    return successResponse(
      res,
      "Artist berhasil diperbarui",
      data
    );
  } catch (error) {
    next(error);
  }
};


export const deleteArtist = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    const [eventsResult, performancesResult] = await Promise.all([
      supabase
        .from("events")
        .select("title")
        .eq("artist_id", id),
      supabase
        .from("event_performances")
        .select("events(title)")
        .eq("artist_id", id),
    ]);

    if (eventsResult.error) {
      throw eventsResult.error;
    }

    if (performancesResult.error) {
      throw performancesResult.error;
    }

    const relatedEventTitles = new Set([
      ...(eventsResult.data || []).map((event) => event.title),
      ...(performancesResult.data || [])
        .map((performance) => performance.events?.title)
        .filter(Boolean),
    ]);

    if (relatedEventTitles.size > 0) {
      const eventTitles = [...relatedEventTitles].slice(0, 3);
      const remainingCount = relatedEventTitles.size - eventTitles.length;
      const extraEvents = remainingCount > 0
        ? ` dan ${remainingCount} event lainnya`
        : "";

      return errorResponse(
        res,
        `Artis tidak dapat dihapus karena masih digunakan oleh ${eventTitles.map((title) => `"${title}"`).join(", ")}${extraEvents}. Hapus atau pindahkan event terkait terlebih dahulu.`,
        409
      );
    }

    const { data, error } =
      await supabase
        .from("artists")
        .delete()
        .eq("id", id)
        .select()
        .maybeSingle();

    if (error) {
      if (
        error.code === "23503" &&
        (error.message?.includes("fk_event_artist") ||
          error.message?.includes("fk_event_performance_artist"))
      ) {
        return errorResponse(
          res,
          "Artis tidak dapat dihapus karena masih digunakan oleh satu atau lebih event. Hapus atau pindahkan event terkait terlebih dahulu.",
          409
        );
      }

      throw error;
    }

    if (!data) {
      return errorResponse(
        res,
        "Artist tidak ditemukan",
        404
      );
    }

    return successResponse(
      res,
      "Artist berhasil dihapus",
      data
    );
  } catch (error) {
    next(error);
  }
};
