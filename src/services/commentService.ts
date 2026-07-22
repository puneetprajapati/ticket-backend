import mongoose from "mongoose";
import { AppError } from "../lib/errors";
import type { CreateCommentInput } from "../lib/validators";
import { Comment, type ICommentDocument } from "../models/comment.model";
import { Ticket } from "../models/ticket.model";

function assertObjectId(id: string, field = "id"): mongoose.Types.ObjectId {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${field}`, "INVALID_ID", 400);
  }
  return new mongoose.Types.ObjectId(id);
}

export async function addComment(
  ticketId: string,
  input: CreateCommentInput,
  createdBy: string
): Promise<ICommentDocument> {
  const ticketObjectId = assertObjectId(ticketId, "ticketId");
  const createdById = assertObjectId(createdBy, "createdBy");

  const ticket = await Ticket.findById(ticketObjectId);
  if (!ticket) {
    throw new AppError("Ticket not found", "NOT_FOUND", 404);
  }

  return Comment.create({
    ticketId: ticketObjectId,
    message: input.message,
    createdBy: createdById,
  });
}
