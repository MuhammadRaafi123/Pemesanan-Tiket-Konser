import { z } from "zod";


// =====================================================
// REGISTER
// =====================================================

export const registerSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(
        3,
        "Nama minimal 3 karakter"
      )
      .max(
        150,
        "Nama maksimal 150 karakter"
      ),

    email: z
      .string()
      .email(
        "Format email tidak valid"
      ),

    password: z
      .string()
      .min(
        8,
        "Password minimal 8 karakter"
      )
      .max(
        100,
        "Password maksimal 100 karakter"
      ),

    phone: z
      .string()
      .min(
        8,
        "Nomor telepon minimal 8 karakter"
      )
      .max(
        30,
        "Nomor telepon maksimal 30 karakter"
      )
      .optional(),
  }),
});

export const createStaffAdminSchema = z.object({
  body: z.object({
    name: z.string().trim().min(3, "Nama minimal 3 karakter").max(150),
    email: z.string().trim().email("Format email tidak valid").max(255),
    password: z.string().min(8, "Password minimal 8 karakter").max(100),
    phone: z.string().trim().max(30, "Nomor telepon maksimal 30 karakter").optional(),
    role: z.enum(["staff", "admin"], { message: "Role harus staff atau admin" }),
  }),
});


// =====================================================
// LOGIN
// =====================================================

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string()
      .email(
        "Format email tidak valid"
      ),

    password: z
      .string()
      .min(
        1,
        "Password wajib diisi"
      ),
  }),
});

// =====================================================
// UPDATE PROFILE
// =====================================================

export const updateProfileSchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(3, "Nama minimal 3 karakter")
      .max(150, "Nama maksimal 150 karakter"),
    phone: z
      .string()
      .trim()
      .max(30, "Nomor telepon maksimal 30 karakter")
      .optional(),
    email: z.string().trim().email("Format email tidak valid").max(255).optional(),
    favorite_genre: z.string().trim().max(100, "Genre favorit maksimal 100 karakter").optional(),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    current_password: z
      .string()
      .min(1, "Kata sandi saat ini wajib diisi")
      .max(100, "Kata sandi saat ini maksimal 100 karakter"),
    new_password: z
      .string()
      .min(8, "Kata sandi baru minimal 8 karakter")
      .max(100, "Kata sandi baru maksimal 100 karakter"),
  }),
});


// =====================================================
// FORGOT PASSWORD
// =====================================================

export const forgotPasswordSchema =
  z.object({
    body: z.object({
      email: z
        .string()
        .email(
          "Format email tidak valid"
        ),
    }),
  });


// =====================================================
// RESET PASSWORD
// =====================================================

export const resetPasswordSchema =
  z.object({
    body: z.object({
      token: z
        .string()
        .min(
          1,
          "Token reset wajib diisi"
        ),

      new_password: z
        .string()
        .min(
          8,
          "Password baru minimal 8 karakter"
        )
        .max(
          100,
          "Password baru maksimal 100 karakter"
        ),
    }),
  });
