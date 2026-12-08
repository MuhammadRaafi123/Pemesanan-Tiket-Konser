import { z } from "zod";

export const reviewCatalogRequestSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive("ID permintaan tidak valid"),
  }),
  body: z.object({
    decision: z.enum(["approved", "rejected"], { message: "Keputusan harus approved atau rejected" }),
    note: z.string().trim().max(1000, "Catatan maksimal 1000 karakter").optional(),
  }),
});
