import { Schema, model, type Document, type Types } from "mongoose";
import type { Status } from "../services/ticketStatusService";

export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";

export interface ITicket {
  title: string;
  description: string;
  priority: TicketPriority;
  status: Status;
  assignedTo: Types.ObjectId | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITicketDocument extends ITicket, Document {
  _id: Types.ObjectId;
}

const ticketSchema = new Schema<ITicketDocument>(
  {
    title: { type: String, required: true, trim: true, minlength: 1 },
    description: { type: String, required: true, trim: true, minlength: 1 },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Urgent"] satisfies TicketPriority[],
      required: true,
    },
    status: {
      type: String,
      enum: ["Open", "In Progress", "Resolved", "Closed", "Cancelled"],
      required: true,
      default: "Open",
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

export const Ticket = model<ITicketDocument>("Ticket", ticketSchema);
