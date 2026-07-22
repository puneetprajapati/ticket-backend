import type { Request, Response } from "express";
import { resolveUserId } from "../lib/userContext";
import { serializeDocument, serializeDocuments } from "../lib/serialize";
import {
  CreateTicketSchema,
  UpdateTicketSchema,
} from "../lib/validators";
import * as ticketService from "../services/ticketService";

export async function createTicket(
  req: Request,
  res: Response
): Promise<void> {
  const input = CreateTicketSchema.parse(req.body);
  const createdBy = await resolveUserId(req);
  const ticket = await ticketService.createTicket(input, createdBy);
  res.status(201).json(serializeDocument(ticket));
}

export async function listTickets(
  req: Request,
  res: Response
): Promise<void> {
  const tickets = await ticketService.listTickets({
    status: typeof req.query.status === "string" ? req.query.status : undefined,
    search: typeof req.query.search === "string" ? req.query.search : undefined,
    priority:
      typeof req.query.priority === "string" ? req.query.priority : undefined,
    assignee:
      typeof req.query.assignee === "string" ? req.query.assignee : undefined,
  });
  res.status(200).json(serializeDocuments(tickets));
}

export async function getTicketById(
  req: Request,
  res: Response
): Promise<void> {
  const { ticket, comments } = await ticketService.getTicketById(
    req.params.id
  );
  res.status(200).json({
    ...serializeDocument(ticket),
    comments: serializeDocuments(comments),
  });
}

export async function updateTicket(
  req: Request,
  res: Response
): Promise<void> {
  const input = UpdateTicketSchema.parse(req.body);
  const ticket = await ticketService.updateTicket(req.params.id, input);
  res.status(200).json(serializeDocument(ticket));
}
