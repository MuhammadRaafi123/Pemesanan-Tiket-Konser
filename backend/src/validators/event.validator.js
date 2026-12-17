import { z } from "zod";

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Waktu harus menggunakan format HH:mm");

const performanceSchema = z.object({
  artist_id: z
    .coerce
    .number()
    .int("Artist ID harus berupa angka")
    .positive("Artist ID harus lebih dari 0"),
  start_time: timeSchema.nullable(),
  end_time: timeSchema.nullable(),
  sort_order: z.coerce.number().int().min(0),
});

const performancesSchema = z
  .string()
  .transform((value, context) => {
    try {
      return JSON.parse(value);
    } catch {
      context.addIssue({
        code: "custom",
        message: "Format lineup artis tidak valid",
      });
      return z.NEVER;
    }
  })
  .pipe(z.array(performanceSchema).min(1, "Event harus memiliki minimal satu artis"))
  .superRefine((performances, context) => {
    const artistIds = new Set();
    const sortOrders = new Set();
    performances.forEach((performance, index) => {
      if (artistIds.has(performance.artist_id)) {
        context.addIssue({
          code: "custom",
          path: [index, "artist_id"],
          message: "Artis tidak boleh dipilih lebih dari sekali dalam satu event",
        });
      }
      artistIds.add(performance.artist_id);

      if (sortOrders.has(performance.sort_order)) {
        context.addIssue({
          code: "custom",
          path: [index, "sort_order"],
          message: "Urutan penampilan tidak boleh duplikat",
        });
      }
      sortOrders.add(performance.sort_order);

      if (performance.end_time && !performance.start_time) {
        context.addIssue({
          code: "custom",
          path: [index, "start_time"],
          message: "Jam mulai harus diisi jika jam selesai ditentukan",
        });
      } else if (
        performance.end_time &&
        performance.start_time &&
        performance.end_time <= performance.start_time
      ) {
        context.addIssue({
          code: "custom",
          path: [index, "end_time"],
          message: "Jam selesai harus setelah jam mulai",
        });
      }
    });
  });

const setlistSchema = z
  .string()
  .optional()
  .transform((value, context) => {
    if (!value) return [];
    try {
      return JSON.parse(value);
    } catch {
      context.addIssue({ code: "custom", message: "Format setlist lagu tidak valid" });
      return z.NEVER;
    }
  })
  .pipe(z.array(z.object({
    order: z.coerce.number().int().positive(),
    title: z.string().trim().min(1).max(255),
    artist_name: z.string().trim().max(255).nullable().optional(),
    note: z.string().trim().max(500).nullable().optional(),
  })).max(100, "Setlist maksimal 100 lagu"));

export const createEventSchema = z.object({
  body: z.object({
    title: z
      .string()
      .min(3, "Judul event minimal 3 karakter")
      .max(255, "Judul event maksimal 255 karakter"),

    description: z
      .string()
      .min(10, "Deskripsi minimal 10 karakter"),

    location: z
      .string()
      .min(3, "Lokasi minimal 3 karakter")
      .max(255, "Lokasi maksimal 255 karakter"),

    address: z.string().trim().max(500, "Alamat maksimal 500 karakter").optional(),

    event_date: z
      .string()
      .datetime({
        message:
          "Format tanggal harus ISO datetime",
      }),

    status: z.enum(["open", "closed"], {
      message: "Status harus open atau closed",
    }),

    genre: z.string().trim().max(100, "Genre event maksimal 100 karakter").optional(),

    performances: performancesSchema,
    setlist: setlistSchema,
  }),
});

export const updateEventSchema = z.object({
  body: z.object({
    title: z
      .string()
      .min(3, "Judul event minimal 3 karakter")
      .max(255, "Judul event maksimal 255 karakter"),

    description: z
      .string()
      .min(10, "Deskripsi minimal 10 karakter"),

    location: z
      .string()
      .min(3, "Lokasi minimal 3 karakter")
      .max(255, "Lokasi maksimal 255 karakter"),

    address: z.string().trim().max(500, "Alamat maksimal 500 karakter").optional(),

    event_date: z
      .string()
      .datetime({
        message:
          "Format tanggal harus ISO datetime",
      }),

    status: z
      .enum(["open", "closed"], {
        message: "Status harus open atau closed",
      }),

    genre: z.string().trim().max(100, "Genre event maksimal 100 karakter").optional(),

    performances: performancesSchema,
    setlist: setlistSchema,
  }),
});
