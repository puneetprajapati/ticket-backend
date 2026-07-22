import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import type { Express } from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { connectDB, disconnectDB } from "../db/mongoose";
import { Ticket } from "../models/ticket.model";
import { User } from "../models/user.model";
import { createApp } from "../server";
import type { Status } from "../services/ticketStatusService";

const ALL_STATUSES: Status[] = [
  "Open",
  "In Progress",
  "Resolved",
  "Closed",
  "Cancelled",
];

const validTransitions: Array<{ from: Status; to: Status }> = [
  { from: "Open", to: "In Progress" },
  { from: "Open", to: "Cancelled" },
  { from: "In Progress", to: "Resolved" },
  { from: "In Progress", to: "Cancelled" },
  { from: "Resolved", to: "Closed" },
];

const invalidTransitions: Array<{ from: Status; to: Status }> = [
  { from: "Open", to: "Resolved" },
  { from: "In Progress", to: "Closed" },
  { from: "Closed", to: "Open" },
  { from: "Cancelled", to: "Open" },
];

describe("ticket status state machine (integration)", () => {
  let mongoServer: MongoMemoryServer;
  let app: Express;
  let ticketsByStatus: Record<Status, string>;
  let creatorId: mongoose.Types.ObjectId;
  let userId: string;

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
    await Promise.all([User.deleteMany({}), Ticket.deleteMany({})]);

    const [agent, admin, customer] = await User.create([
      { name: "Agent One", email: "agent@example.com", role: "agent" },
      { name: "Admin User", email: "admin@example.com", role: "admin" },
      { name: "Customer User", email: "customer@example.com", role: "customer" },
    ]);

    creatorId = agent._id;
    userId = agent._id.toString();

    const seeded = await Ticket.create(
      ALL_STATUSES.map((status) => ({
        title: `${status} ticket`,
        description: `Seeded ticket in ${status}`,
        priority: "Medium" as const,
        status,
        assignedTo: status === "In Progress" ? admin._id : null,
        createdBy: status === "Open" ? customer._id : creatorId,
      }))
    );

    ticketsByStatus = ALL_STATUSES.reduce(
      (acc, status, index) => {
        acc[status] = seeded[index]._id.toString();
        return acc;
      },
      {} as Record<Status, string>
    );
  });

  it("seeds users and a ticket for every status", async () => {
    expect(await User.countDocuments()).toBe(3);
    expect(await Ticket.countDocuments()).toBe(ALL_STATUSES.length);

    for (const status of ALL_STATUSES) {
      const ticket = await Ticket.findById(ticketsByStatus[status]);
      expect(ticket?.status).toBe(status);
    }
  });

  it.each(validTransitions)(
    "allows $from → $to",
    async ({ from, to }) => {
      const ticketId = ticketsByStatus[from];

      const res = await request(app)
        .put(`/api/tickets/${ticketId}`)
        .set("x-user-id", userId)
        .send({ status: to });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe(to);

      const stored = await Ticket.findById(ticketId);
      expect(stored?.status).toBe(to);
    }
  );

  it.each(invalidTransitions)(
    "rejects $from → $to",
    async ({ from, to }) => {
      const ticketId = ticketsByStatus[from];

      const res = await request(app)
        .put(`/api/tickets/${ticketId}`)
        .set("x-user-id", userId)
        .send({ status: to });

      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(res.status).toBeLessThan(500);
      expect(res.body.error).toMatchObject({
        message: "Invalid status transition",
        code: "INVALID_TRANSITION",
      });

      const stored = await Ticket.findById(ticketId);
      expect(stored?.status).toBe(from);
    }
  );
});
