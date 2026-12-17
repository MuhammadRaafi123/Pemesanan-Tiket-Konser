import { errorResponse } from "../utils/apiResponse.js";

export const validate = (schema) => {
  return (req, res, next) => {
    // VALIDATION

    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });


    // =========================================
    // VALIDATION ERROR
    // =========================================

    if (!result.success) {
      const errors =
        result.error.issues.map(
          (issue) => ({
            field:
              issue.path.join("."),

            message:
              issue.message,
          })
        );


      return errorResponse(
        res,
        "Validasi gagal",
        400,
        errors
      );
    }


    // =========================================
    // SIMPAN HASIL VALIDASI
    // =========================================

    req.validated =
      result.data;


    next();
  };
};
