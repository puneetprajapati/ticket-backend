import mongoose, { type FilterQuery } from "mongoose";
import { AppError } from "../lib/errors";
import type {
  CreateTicketInput,
  UpdateTicketInput,
} from "../lib/validators";
import { Comment, type ICommentDocument } from "../models/comment.model";
import { Ticket, type ITicketDocument, type TicketPriority } from "../models/ticket.model";
import { User } from "../models/user.model";
import { canTransition, type Status } from "./ticketStatusService";

function assertObjectId(id: string, field = "id"): mongoose.Types.ObjectId {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${field}`, "INVALID_ID", 400);
  }
  return new mongoose.Types.ObjectId(id);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function resolveAssigneeId(
  assignedTo: string
): Promise<mongoose.Types.ObjectId> {
  const assigneeId = assertObjectId(assignedTo, "assignedTo");
  const user = await User.findById(assigneeId);

  if (!user) {
    throw new AppError("Assignee user not found", "NOT_FOUND", 404);
  }

  return assigneeId;
}

export interface ListTicketsQuery {
  status?: string;
  search?: string;
  priority?: string;
  assignee?: string;
}

export async function createTicket(
  input: CreateTicketInput,
  createdBy: string
): Promise<ITicketDocument> {
  const createdById = assertObjectId(createdBy, "createdBy");

  const ticket = await Ticket.create({
    title: input.title,
    description: input.description,
    priority: input.priority,
    status: input.status,
    assignedTo: input.assignedTo
      ? await resolveAssigneeId(input.assignedTo)
      : null,
    createdBy: createdById,
  });

  await ticket.populate({ path: "assignedTo", select: "name email" });
  return ticket;
}

export async function listTickets(
  query: ListTicketsQuery
): Promise<ITicketDocument[]> {
  const filter: FilterQuery<ITicketDocument> = {};

  if (query.status) {
    filter.status = query.status as Status;
  }

  if (query.priority) {
    filter.priority = query.priority as TicketPriority;
  }

  if (query.assignee) {
    filter.assignedTo = assertObjectId(query.assignee, "assignee");
  }

  if (query.search && query.search.trim() !== "") {
    const pattern = new RegExp(escapeRegex(query.search.trim()), "i");
    filter.$or = [{ title: pattern }, { description: pattern }];
  }

  return Ticket.find(filter)
    .populate({ path: "assignedTo", select: "name email" })
    .sort({ createdAt: -1 });
}

export async function getTicketById(id: string): Promise<{
  ticket: ITicketDocument;
  comments: ICommentDocument[];
}> {
  const ticketId = assertObjectId(id);
  const ticket = await Ticket.findById(ticketId).populate({
    path: "assignedTo",
    select: "name email",
  });

  if (!ticket) {
    throw new AppError("Ticket not found", "NOT_FOUND", 404);
  }

  const comments = await Comment.find({ ticketId }).sort({ createdAt: 1 });
  return { ticket, comments };
}

export async function updateTicket(
  id: string,
  input: UpdateTicketInput
): Promise<ITicketDocument> {
  const ticketId = assertObjectId(id);
  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    throw new AppError("Ticket not found", "NOT_FOUND", 404);
  }

  if (input.status !== undefined && input.status !== ticket.status) {
    if (!canTransition(ticket.status, input.status)) {
      throw new AppError(
        "Invalid status transition",
        "INVALID_TRANSITION",
        400
      );
    }
    ticket.status = input.status;
  }

  if (input.title !== undefined) {
    ticket.title = input.title;
  }
  if (input.description !== undefined) {
    ticket.description = input.description;
  }
  if (input.priority !== undefined) {
    ticket.priority = input.priority;
  }
  if (input.assignedTo !== undefined) {
    ticket.assignedTo =
      input.assignedTo === null
        ? null
        : await resolveAssigneeId(input.assignedTo);
  }

  await ticket.save();
  await ticket.populate({ path: "assignedTo", select: "name email" });
  return ticket;
}
