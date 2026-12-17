import supabase from "../config/supabase.js";

import {
  successResponse,
  errorResponse,
} from "../utils/apiResponse.js";

const saveEventWithPerformances = async (eventId, event, poster) => {
  const { data, error } = await supabase.rpc(
    "save_event_with_performances",
    {
      p_event_id: eventId,
      p_title: event.title,
      p_description: event.description,
      p_location: event.location,
      p_event_date: event.event_date,
      p_status: event.status,
      p_poster: poster,
      p_performances: event.performances,
    }
  );

  if (error) {
    return { data: null, error };
  }

  const savedEvent = Array.isArray(data) ? data[0] : data;
  if (!savedEvent?.id) {
    return { data: null, error: new Error("Event gagal disimpan.") };
  }
  const { data: eventWithSetlist, error: setlistError } = await supabase
    .from("events")
    .update({
      setlist: event.setlist ?? [],
      genre: event.genre?.trim() || null,
      address: event.address?.trim() || null,
    })
    .eq("id", savedEvent.id)
    .select()
    .single();

  if (setlistError) {
    return { data: null, error: setlistError };
  }

  return {
    data: eventWithSetlist,
    error: null,
  };
};

export const getEvents = async (
  req,
  res,
  next
) => {
  try {
    const { data, error } =
      await supabase
        .from("events")
        .select(`
          *,
          artists (
            id,
            name,
            photo,
            genre
          ),
          performances:event_performances (
            id,
            artist_id,
            start_time,
            end_time,
            sort_order,
            artist:artists (
              id,
              name,
              photo,
              genre
            )
          ),
          ticket_categories (
            id,
            category_name,
            price,
            quota,
            remaining,
            reserved
          )
        `)
        .order("event_date", {
          ascending: true,
        });

    if (error) {
      throw error;
    }

    return successResponse(
      res,
      "Data event berhasil diambil",
      data
    );
  } catch (error) {
    next(error);
  }
};


export const getEventById = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    const { data, error } =
      await supabase
        .from("events")
        .select(`
          *,
          artists (
            id,
            name,
            photo,
            description,
            genre
          ),
          performances:event_performances (
            id,
            artist_id,
            start_time,
            end_time,
            sort_order,
            artist:artists (
              id,
              name,
              photo,
              genre
            )
          ),
          ticket_categories (
            id,
            category_name,
            price,
            quota,
            remaining,
            reserved
          )
        `)
        .eq("id", id)
        .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return errorResponse(
        res,
        "Event tidak ditemukan",
        404
      );
    }

    return successResponse(
      res,
      "Detail event berhasil diambil",
      data
    );
  } catch (error) {
    next(error);
  }
};

export const getBookedSeats = async (req, res, next) => {
  try {
    const categoryId = Number(req.query.categoryId);
    if (!Number.isInteger(categoryId) || categoryId <= 0) return errorResponse(res, "Kategori tiket tidak valid", 400);
    const { data: category, error: categoryError } = await supabase.from("ticket_categories").select("id").eq("id", categoryId).eq("event_id", req.params.id).maybeSingle();
    if (categoryError) throw categoryError;
    if (!category) return errorResponse(res, "Kategori tiket tidak ditemukan", 404);
    const { data, error } = await supabase
      .from("ticket_seat_reservations")
      .select("seat_number, orders!inner(status,expires_at)")
      .eq("ticket_category_id", categoryId);
    if (error) throw error;
    const now = Date.now();
    const booked = (data || []).filter((seat) => seat.orders?.status === "paid" || (seat.orders?.status === "pending" && seat.orders?.expires_at && new Date(seat.orders.expires_at).getTime() > now)).map((seat) => seat.seat_number);
    return successResponse(res, "Kursi yang sudah dipesan berhasil diambil", booked);
  } catch (error) { next(error); }
};


export const createEvent = async (
  req,
  res,
  next
) => {
  try {
    const poster = req.file
      ? `/uploads/posters/${req.file.filename}`
      : null;

    const { data, error } = await saveEventWithPerformances(
      null,
      req.validated.body,
      poster
    );
    if (error) {
      throw error;
    }

    if (!data) {
      throw new Error("Event gagal dibuat.");
    }

    return successResponse(
      res,
      "Event berhasil dibuat",
      data,
      201
    );
  } catch (error) {
    next(error);
  }
};


export const updateEvent = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;
    const poster = req.file
      ? `/uploads/posters/${req.file.filename}`
      : null;

    const { data, error } = await saveEventWithPerformances(
      id,
      req.validated.body,
      poster
    );
    if (error) {
      if (error.code === "P0002") {
        return errorResponse(res, "Event tidak ditemukan", 404);
      }

      throw error;
    }

    if (!data) {
      return errorResponse(
        res,
        "Event tidak ditemukan",
        404
      );
    }

    return successResponse(
      res,
      "Event berhasil diperbarui",
      data
    );
  } catch (error) {
    next(error);
  }
};


export const deleteEvent = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    const { data, error } =
      await supabase
        .from("events")
        .delete()
        .eq("id", id)
        .select()
        .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return errorResponse(
        res,
        "Event tidak ditemukan",
        404
      );
    }

    return successResponse(
      res,
      "Event berhasil dihapus",
      data
    );
  } catch (error) {
    next(error);
  }
};
