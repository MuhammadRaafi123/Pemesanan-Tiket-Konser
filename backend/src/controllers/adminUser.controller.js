import bcrypt from "bcryptjs";
import supabase from "../config/supabase.js";
import { successResponse } from "../utils/apiResponse.js";

export const getAdminUsers = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("users")
      .select("id, name, email, phone, favorite_genre, role, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return successResponse(res, "Data pengguna berhasil diambil", data);
  } catch (error) {
    next(error);
  }
};

export const createStaffAdmin = async (req, res, next) => {
  try {
    const { name, email, password, phone, role } = req.validated.body;
    const normalizedEmail = email.trim().toLowerCase();
    const hashedPassword = await bcrypt.hash(password, 10);
    const { data, error } = await supabase.from("users").insert({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone?.trim() || null,
      role,
    }).select("id, name, email, phone, role, created_at").single();

    if (error?.code === "23505") {
      return res.status(409).json({ success: false, message: "Email tersebut sudah terdaftar." });
    }
    if (error) throw error;

    return successResponse(res, "Akun berhasil ditambahkan", data, 201);
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    const { role } = req.body || {};
    const allowedRoles = ["customer", "staff", "admin", "super_admin"];

    if (!Number.isSafeInteger(userId) || userId < 1 || !allowedRoles.includes(role)) {
      return res.status(400).json({ success: false, message: "ID pengguna atau role tidak valid." });
    }
    if (userId === Number(req.user.id)) {
      return res.status(400).json({ success: false, message: "Role akun yang sedang digunakan tidak dapat diubah." });
    }

    const { data, error } = await supabase.from("users").update({ role })
      .eq("id", userId).select("id, name, email, role").maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, message: "Pengguna tidak ditemukan." });

    return successResponse(res, "Role pengguna berhasil diperbarui", data);
  } catch (error) {
    next(error);
  }
};
