import express from "express";
import { createStaffAdmin, getAdminUsers, updateUserRole } from "../controllers/adminUser.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authorize } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createStaffAdminSchema } from "../validators/auth.validator.js";

const router = express.Router();

router.get("/", authenticate, authorize("admin", "super_admin"), getAdminUsers);
router.post("/", authenticate, authorize("super_admin"), validate(createStaffAdminSchema), createStaffAdmin);
router.patch("/:id/role", authenticate, authorize("super_admin"), updateUserRole);

export default router;
