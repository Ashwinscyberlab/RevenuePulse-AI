import { Request, Response, NextFunction } from "express";
import { dashboardService } from "./dashboard.service";
import { sendSuccess } from "../../utils/response";

export class DashboardController {
  async getSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const summary = await dashboardService.getSummary(req.businessId!);
      sendSuccess(res, summary);
    } catch (err) {
      next(err);
    }
  }
}

export const dashboardController = new DashboardController();
