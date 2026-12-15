import express from "express";
import {
  getCatalogRequests,
  getMyCatalogRequests,
  reviewCatalogRequest,
  submitArtistRequest,
  submitEventRequest,
} from "../controllers/catalogRequest.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createArtistSchema } from "../validators/artist.validator.js";
import { reviewCatalogRequestSchema } from "../validators/catalogRequest.validator.js";
import { createEventSchema } from "../validators/event.validator.js";

const router = express.Router();

router.get("/mine", authenticate, authorize("staff"), getMyCatalogRequests);
router.get("/", authenticate, authorize("admin", "super_admin"), getCatalogRequests);
router.post("/artists", authenticate, authorize("staff"), upload.single("photo"), validate(createArtistSchema), submitArtistRequest);
router.post("/events", authenticate, authorize("staff"), upload.single("poster"), validate(createEventSchema), submitEventRequest);
router.patch("/:id/review", authenticate, authorize("admin", "super_admin"), validate(reviewCatalogRequestSchema), reviewCatalogRequest);

export default router;
