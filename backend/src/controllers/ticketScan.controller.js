import supabase from "../config/supabase.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";

export const scanTicket = async (req, res, next) => {
  try {
    let payload;
    try {
      payload = JSON.parse(req.validated.body.qr_data);
    } catch {
      return errorResponse(res, "QR tiket tidak valid.", 400);
    }

    if (!payload?.order_id || !payload?.order_code || !payload?.user_id) {
      return errorResponse(res, "QR ini bukan QR tiket Tixora yang valid.", 400);
    }

    const { data: order, error } = await supabase
      .from("orders")
      .select("id,order_code,user_id,status,ticket_used_at,order_items(qty,ticket_categories(category_name,events(title,event_date,location)))")
      .eq("id", payload.order_id)
      .maybeSingle();
    if (error) throw error;

    if (
      !order ||
      String(order.order_code) !== String(payload.order_code) ||
      String(order.user_id) !== String(payload.user_id)
    ) {
      return errorResponse(res, "Tiket tidak ditemukan atau QR tidak cocok.", 404);
    }
    if (order.status !== "paid") {
      return errorResponse(res, "Pembayaran tiket belum berhasil.", 409);
    }
    if (order.ticket_used_at) {
      return errorResponse(res, "Tiket ini sudah pernah digunakan.", 409, {
        used_at: order.ticket_used_at,
      });
    }

    const { data: checkedIn, error: checkInError } = await supabase
      .from("orders")
      .update({ ticket_used_at: new Date().toISOString(), ticket_used_by: req.user.id })
      .eq("id", order.id)
      .eq("status", "paid")
      .is("ticket_used_at", null)
      .select("ticket_used_at")
      .maybeSingle();
    if (checkInError) throw checkInError;
    if (!checkedIn) {
      return errorResponse(res, "Tiket ini sudah pernah digunakan.", 409);
    }

    const items = (order.order_items || []).map((item) => ({
      name: item.ticket_categories?.category_name || "Tiket konser",
      quantity: item.qty,
      event: item.ticket_categories?.events?.title || "Event",
    }));

    return successResponse(res, "Tiket valid. Check-in berhasil.", {
      order_code: order.order_code,
      checked_in_at: checkedIn.ticket_used_at,
      items,
      event: order.order_items?.[0]?.ticket_categories?.events || null,
    });
  } catch (error) {
    next(error);
  }
};
