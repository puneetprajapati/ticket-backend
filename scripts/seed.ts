import dotenv from "dotenv";
import path from "path";
import { connectDB, disconnectDB } from "../src/db/mongoose";
import { Comment } from "../src/models/comment.model";
import { Ticket } from "../src/models/ticket.model";
import { User } from "../src/models/user.model";
import type { Status } from "../src/services/ticketStatusService";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function seed(): Promise<void> {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Ticket.deleteMany({}),
    Comment.deleteMany({}),
  ]);

  const [admin, userOne, userTwo] = await User.create([
    { name: "Admin", email: "admin@example.com", role: "admin" },
    { name: "Alice User", email: "alice@example.com", role: "customer" },
    { name: "Bob User", email: "bob@example.com", role: "customer" },
  ]);

  const statuses: Status[] = [
    "Open",
    "In Progress",
    "Resolved",
    "Closed",
    "Cancelled",
  ];

  const tickets = await Ticket.create(
    statuses.map((status, index) => ({
      title: `${status} ticket`,
      description: `Seeded ${status} ticket #${index + 1}`,
      priority: (["Low", "Medium", "High", "Urgent", "Medium"] as const)[index],
      status,
      assignedTo: status === "In Progress" || status === "Resolved" ? admin._id : null,
      createdBy: index % 2 === 0 ? userOne._id : userTwo._id,
    }))
  );

  const [open, inProgress, resolved, closed] = tickets;

  await Comment.create([
    {
      ticketId: open._id,
      message: "Thanks for opening this — looking into it.",
      createdBy: admin._id,
    },
    {
      ticketId: open._id,
      message: "Any ETA on a fix?",
      createdBy: userOne._id,
    },
    {
      ticketId: inProgress._id,
      message: "Started investigating the logs.",
      createdBy: admin._id,
    },
    {
      ticketId: inProgress._id,
      message: "Reproduced on staging.",
      createdBy: userTwo._id,
    },
    {
      ticketId: resolved._id,
      message: "Fix deployed; please verify.",
      createdBy: admin._id,
    },
    {
      ticketId: closed._id,
      message: "Confirmed fixed. Closing out.",
      createdBy: userOne._id,
    },
  ]);

  const [userCount, ticketCount, commentCount] = await Promise.all([
    User.countDocuments(),
    Ticket.countDocuments(),
    Comment.countDocuments(),
  ]);

  console.log("Seed complete:");
  console.log(`  users:    ${userCount}`);
  console.log(`  tickets:  ${ticketCount}`);
  console.log(`  comments: ${commentCount}`);

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err);
  try {
    await disconnectDB();
  } catch {
    // ignore
  }
  process.exit(1);
});
