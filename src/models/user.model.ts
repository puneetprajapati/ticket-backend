import { Schema, model, type Document, type Types } from "mongoose";

export type UserRole = "customer" | "agent" | "admin";

export interface IUser {
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document {
  _id: Types.ObjectId;
}

const userSchema = new Schema<IUserDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 1 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ["customer", "agent", "admin"] satisfies UserRole[],
      required: true,
    },
  },
  { timestamps: true }
);

export const User = model<IUserDocument>("User", userSchema);
