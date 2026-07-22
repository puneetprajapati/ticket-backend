import { z } from "zod";
import type { Status } from "../services/ticketStatusService";

const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid ObjectId");

const assigneeIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Assignee must be a valid user id");

const prioritySchema = z.enum(["Low", "Medium", "High", "Urgent"]);

const statusSchema = z.enum([
  "Open",
  "In Progress",
  "Resolved",
  "Closed",
  "Cancelled",
]) satisfies z.ZodType<Status>;

export const CreateTicketSchema = z.object({
  title: z.string().min(1).trim(),
  description: z.string().min(1).trim(),
  priority: prioritySchema,
  status: statusSchema.default("Open"),
  assignedTo: assigneeIdSchema.optional(),
});

export const UpdateTicketSchema = z.object({
  title: z.string().min(1).trim().optional(),
  description: z.string().min(1).trim().optional(),
  priority: prioritySchema.optional(),
  assignedTo: assigneeIdSchema.nullable().optional(),
  status: statusSchema.optional(),
});

export const CreateCommentSchema = z.object({
  message: z.string().min(1).trim(),
});

export type CreateTicketInput = z.infer<typeof CreateTicketSchema>;
export type UpdateTicketInput = z.infer<typeof UpdateTicketSchema>;
export type CreateCommentInput = z.infer<typeof CreateCommentSchema>;
