import {
  registerUser,
  loginUser,
  getUserById,
  updateUserProfile,
  changePasswordUser,
  forgotPasswordUser,
  resetPasswordUser,
} from "../services/auth.service.js";

import {
  successResponse,
} from "../utils/apiResponse.js";
import supabase from "../config/supabase.js";


// =====================================================
// REGISTER
// =====================================================

export const register = async (
  req,
  res,
  next
) => {
  try {

    const {
      name,
      email,
      password,
      phone,
    } = req.validated.body;


    const user =
      await registerUser({
        name,
        email,
        password,
        phone,
      });


    return successResponse(
      res,
      "Registrasi berhasil",
      user,
      201
    );

  } catch (error) {
    next(error);
  }
};


// =====================================================
// LOGIN
// =====================================================

export const login = async (
  req,
  res,
  next
) => {
  try {

    const {
      email,
      password,
    } = req.validated.body;


    const result =
      await loginUser({
        email,
        password,
      });


    return successResponse(
      res,
      "Login berhasil",
      result
    );

  } catch (error) {
    next(error);
  }
};


// =====================================================
// PROFILE
// =====================================================

export const getProfile = async (
  req,
  res,
  next
) => {
  try {

    const user = await getUserById(req.user.id);
    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select("status, order_items(qty)")
      .eq("user_id", req.user.id);
    if (ordersError) throw ordersError;

    user.orders_count = orders?.length ?? 0;
    user.tickets_count = (orders || [])
      .filter((order) => order.status === "paid")
      .flatMap((order) => order.order_items || [])
      .reduce((total, item) => total + Number(item.qty || 0), 0);


    return successResponse(
      res,
      "Profile berhasil diambil",
      user
    );

  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const user = await updateUserProfile(req.user.id, req.validated.body);

    return successResponse(
      res,
      "Profil berhasil diperbarui",
      user
    );
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { current_password, new_password } = req.validated.body;

    await changePasswordUser(req.user.id, {
      current_password,
      new_password,
    });

    return successResponse(
      res,
      "Kata sandi berhasil diubah."
    );
  } catch (error) {
    next(error);
  }
};


// =====================================================
// FORGOT PASSWORD
// =====================================================

export const forgotPassword =
  async (
    req,
    res,
    next
  ) => {
    try {

      const {
        email,
      } = req.validated.body;


      await forgotPasswordUser(
        email
      );


      // Sengaja menggunakan response
      // yang sama walaupun email
      // tidak ditemukan.
      return successResponse(
        res,
        "Jika email terdaftar, link reset password telah dikirim"
      );

    } catch (error) {
      next(error);
    }
  };


// =====================================================
// RESET PASSWORD
// =====================================================

export const resetPassword =
  async (
    req,
    res,
    next
  ) => {
    try {

      const {
        token,
        new_password,
      } = req.validated.body;


      await resetPasswordUser({
        token,
        new_password,
      });


      return successResponse(
        res,
        "Password berhasil diubah"
      );

    } catch (error) {
      next(error);
    }
  };
