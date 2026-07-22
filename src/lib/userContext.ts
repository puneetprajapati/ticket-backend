import type { Request } from "express";
import mongoose from "mongoose";
import { User } from "../models/user.model";
import { AppError } from "./errors";

const DEFAULT_USER_EMAIL = "admin@example.com";

export async function resolveUserId(req: Request): Promise<string> {
  const header = req.header("x-user-id");

  if (header) {
    if (!mongoose.Types.ObjectId.isValid(header)) {
      throw new AppError("Invalid x-user-id header", "INVALID_ID", 400);
    }
    return header;
  }

  let user = await User.findOne({ email: DEFAULT_USER_EMAIL });
  if (!user) {
    user = await User.create({
      name: "Admin",
      email: DEFAULT_USER_EMAIL,
      role: "admin",
    });
  }

  return user._id.toString();
}
