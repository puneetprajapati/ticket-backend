import { Router } from "express";
import * as ticketController from "../controllers/ticketController";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post("/tickets", asyncHandler(ticketController.createTicket));
router.get("/tickets", asyncHandler(ticketController.listTickets));
router.get("/tickets/:id", asyncHandler(ticketController.getTicketById));
router.put("/tickets/:id", asyncHandler(ticketController.updateTicket));

export default router;
