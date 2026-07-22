import { User, type IUserDocument } from "../models/user.model";

export async function listUsers(): Promise<IUserDocument[]> {
  return User.find().sort({ name: 1 });
}
