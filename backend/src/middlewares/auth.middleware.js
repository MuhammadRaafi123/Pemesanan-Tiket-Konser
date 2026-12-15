import jwt from "jsonwebtoken";
import { errorResponse } from "../utils/apiResponse.js";
import supabase from "../config/supabase.js";

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return errorResponse(
        res,
        "Token tidak ditemukan",
        401
      );
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const { data: user, error } = await supabase
      .from("users").select("id, email, role").eq("id", decoded.id).maybeSingle();
    if (error) throw error;
    if (!user) return errorResponse(res, "Akun tidak ditemukan", 401);

    // Read the current role from the database so a role change takes effect
    // immediately, even while the user's token is still valid.
    req.user = user;

    next();
  } catch (error) {
    if (error?.name === "JsonWebTokenError" || error?.name === "TokenExpiredError") {
      return errorResponse(
        res,
        "Token tidak valid atau sudah kadaluarsa",
        401
      );
    }
    next(error);
  }
};
