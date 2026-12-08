import express from "express";

import authRoutes from "./auth.routes.js";
import artistRoutes from "./artist.routes.js";
import eventRoutes from "./event.routes.js";
import ticketCategoryRoutes from "./ticketCategory.routes.js";
import orderRoutes from "./order.routes.js";
import paymentRoutes from "./payment.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import adminOrderRoutes from "./adminOrder.routes.js";
import adminUserRoutes from "./adminUser.routes.js";
import catalogRequestRoutes from "./catalogRequest.routes.js";
import dummyConcertRoutes from "./dummyConcert.routes.js";

const router = express.Router();


router.use(
  "/auth",
  authRoutes
);

router.use(
  "/artists",
  artistRoutes
);

router.use(
  "/events",
  eventRoutes
);

router.use(
  "/tickets",
  ticketCategoryRoutes
);

router.use(
  "/orders",
  orderRoutes
);

router.use(
  "/payments",
  paymentRoutes
);

router.use(
  "/dashboard",
  dashboardRoutes
);

router.use(
  "/admin",
  adminOrderRoutes
);

router.use(
  "/users",
  adminUserRoutes
);

router.use(
  "/catalog-requests",
  catalogRequestRoutes
);

router.use(
  "/dummy",
  dummyConcertRoutes
);


export default router;
