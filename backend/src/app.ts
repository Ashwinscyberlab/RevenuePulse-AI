import express from "express";
import cors from "cors";
import { errorMiddleware } from "./middleware/error.middleware";
import { authMiddleware } from "./middleware/auth.middleware";
import { authRateLimiter } from "./middleware/rateLimiter";
import { authController } from "./modules/auth/auth.controller";

import authRoutes from "./modules/auth/auth.routes";
import customerRoutes from "./modules/customers/customer.routes";
import categoryRoutes from "./modules/categories/category.routes";
import productRoutes from "./modules/products/product.routes";
import enquiryRoutes from "./modules/enquiries/enquiry.routes";
import orderRoutes from "./modules/orders/order.routes";
import invoiceRoutes from "./modules/invoices/invoice.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";
import aiRoutes from "./modules/ai/ai.routes";

const app = express();

app.set("trust proxy", 1);

// Middlewares
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-business-id"],
  })
);
app.use(express.json());

// Public health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    service: "AI-Powered Business Management API",
  });
});

// Public login endpoint (accessible even with a stale/expired token)
app.post("/api/auth/login", authRateLimiter, (req, res, next) =>
  authController.login(req, res, next)
);

// Protect all /api routes with auth middleware
app.use("/api", authMiddleware);

// Mount modular feature routers
app.use("/api/auth", authRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/ai", aiRoutes);

// Centralized error handling middleware
app.use(errorMiddleware);

export default app;
