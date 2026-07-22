import { Schema, model, type Document, type Types } from "mongoose";

export interface IComment {
  ticketId: Types.ObjectId;
  message: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

export interface ICommentDocument extends IComment, Document {
  _id: Types.ObjectId;
}

const commentSchema = new Schema<ICommentDocument>(
  {
    ticketId: {
      type: Schema.Types.ObjectId,
      ref: "Ticket",
      required: true,
      index: true,
    },
    message: { type: String, required: true, trim: true, minlength: 1 },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Comment = model<ICommentDocument>("Comment", commentSchema);
