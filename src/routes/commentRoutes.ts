import { Router } from "express";
import * as commentController from "../controllers/commentController";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post(
  "/tickets/:ticketId/comments",
  asyncHandler(commentController.addComment)
);

export default router;
