import type { Request, Response } from "express";
import { resolveUserId } from "../lib/userContext";
import { serializeDocument } from "../lib/serialize";
import { CreateCommentSchema } from "../lib/validators";
import * as commentService from "../services/commentService";

export async function addComment(
  req: Request,
  res: Response
): Promise<void> {
  const input = CreateCommentSchema.parse(req.body);
  const createdBy = await resolveUserId(req);
  const comment = await commentService.addComment(
    req.params.ticketId,
    input,
    createdBy
  );
  res.status(201).json(serializeDocument(comment));
}
