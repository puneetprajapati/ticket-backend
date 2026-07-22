import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import type { Express } from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { connectDB, disconnectDB } from "../db/mongoose";
import { Comment } from "../models/comment.model";
import { Ticket } from "../models/ticket.model";
import { User } from "../models/user.model";
import { createApp } from "../server";

describe("tickets API (integration)", () => {
  let mongoServer: MongoMemoryServer;
  let app: Express;
  let userId: string;
  let ticketId: string;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    process.env.DATABASE_URL = mongoServer.getUri();
    await connectDB();
    app = createApp();
  }, 60_000);

  afterAll(async () => {
    await disconnectDB();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Ticket.deleteMany({}),
      Comment.deleteMany({}),
    ]);

    const user = await User.create({
      name: "Agent One",
      email: "agent@example.com",
      role: "agent",
    });
    userId = user._id.toString();

    const ticket = await Ticket.create({
      title: "Login issue",
      description: "User cannot sign in on mobile",
      priority: "High",
      status: "Open",
      assignedTo: null,
      createdBy: user._id,
    });
    ticketId = ticket._id.toString();

    await Comment.create({
      ticketId: ticket._id,
      message: "Initial report received",
      createdBy: user._id,
    });
  });

  describe("POST /api/tickets", () => {
    it("creates a ticket with valid input", async () => {
      const res = await request(app).post("/api/tickets").send({
        title: "New ticket",
        description: "Something broke",
        priority: "Medium",
      });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe("New ticket");
      expect(res.body.status).toBe("Open");
      expect(res.body.createdBy).toBeTruthy();
    });

    it("rejects missing title", async () => {
      const res = await request(app).post("/api/tickets").send({
        description: "No title provided",
        priority: "Low",
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("rejects invalid priority", async () => {
      const res = await request(app).post("/api/tickets").send({
        title: "Bad priority",
        description: "Test",
        priority: "Critical",
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("GET /api/tickets/:id", () => {
    it("returns ticket detail with comments", async () => {
      const res = await request(app).get(`/api/tickets/${ticketId}`);

      expect(res.status).toBe(200);
      expect(res.body.title).toBe("Login issue");
      expect(res.body.comments).toHaveLength(1);
      expect(res.body.comments[0].message).toBe("Initial report received");
    });

    it("returns 404 for unknown ticket", async () => {
      const unknownId = new mongoose.Types.ObjectId().toString();
      const res = await request(app).get(`/api/tickets/${unknownId}`);

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    });

    it("returns 400 for invalid ticket id", async () => {
      const res = await request(app).get("/api/tickets/not-an-object-id");

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("INVALID_ID");
    });
  });

  describe("GET /api/tickets search and filter", () => {
    beforeEach(async () => {
      await Ticket.create([
        {
          title: "Billing question",
          description: "Invoice mismatch",
          priority: "Low",
          status: "Resolved",
          assignedTo: null,
          createdBy: new mongoose.Types.ObjectId(userId),
        },
        {
          title: "Password reset",
          description: "Mobile login issue persists",
          priority: "Medium",
          status: "Open",
          assignedTo: null,
          createdBy: new mongoose.Types.ObjectId(userId),
        },
      ]);
    });

    it("filters by status", async () => {
      const res = await request(app).get("/api/tickets").query({ status: "Open" });

      expect(res.status).toBe(200);
      expect(res.body.every((t: { status: string }) => t.status === "Open")).toBe(
        true
      );
      expect(res.body.length).toBeGreaterThanOrEqual(2);
    });

    it("searches by keyword in title or description", async () => {
      const res = await request(app)
        .get("/api/tickets")
        .query({ search: "mobile" });

      expect(res.status).toBe(200);
      expect(
        res.body.some((t: { title: string }) => t.title === "Password reset")
      ).toBe(true);
      expect(
        res.body.some((t: { title: string }) => t.title === "Login issue")
      ).toBe(true);
    });
  });

  describe("POST /api/tickets/:ticketId/comments", () => {
    it("adds a comment to an existing ticket", async () => {
      const res = await request(app)
        .post(`/api/tickets/${ticketId}/comments`)
        .send({ message: "Escalated to tier 2" });

      expect(res.status).toBe(201);
      expect(res.body.message).toBe("Escalated to tier 2");
      expect(res.body.ticketId).toBe(ticketId);

      const comments = await Comment.find({ ticketId });
      expect(comments).toHaveLength(2);
    });

    it("returns 404 when ticket does not exist", async () => {
      const unknownId = new mongoose.Types.ObjectId().toString();
      const res = await request(app)
        .post(`/api/tickets/${unknownId}/comments`)
        .send({ message: "Orphan comment" });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    });

    it("rejects empty comment message", async () => {
      const res = await request(app)
        .post(`/api/tickets/${ticketId}/comments`)
        .send({ message: "" });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });
  });
});
