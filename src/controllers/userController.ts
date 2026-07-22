import type { Request, Response } from "express";
import { serializeDocuments } from "../lib/serialize";
import * as userService from "../services/userService";

export async function listUsers(_req: Request, res: Response): Promise<void> {
  const users = await userService.listUsers();
  res.status(200).json(serializeDocuments(users));
}
