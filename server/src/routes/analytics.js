import { Router } from "express";
import Event from "../models/Event.js";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";
import { auth, requireRole } from "../middleware/auth.js";
import XLSX from "xlsx";

const router = Router();

router.get("/summary", auth, requireRole("admin"), async (req, res) => {
  try {
    const [eventsCount, tickets, events] = await Promise.all([
      Event.countDocuments(),
      Ticket.find().populate("event"),
      Event.find()
    ]);
    const revenue = tickets.reduce((s, t) => s + (t.event?.price || 0), 0);
    const ticketsSold = tickets.length;
    const attendees = new Set(tickets.map(t => String(t.user))).size;
    res.json({ eventsCount, ticketsSold, revenue, attendees, events });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/demographics", auth, requireRole("admin"), async (req, res) => {
  try {
    const tickets = await Ticket.find();
    const userIds = [...new Set(tickets.map(t => String(t.user)))];
    const users = await User.find({ _id: { $in: userIds } });

    const ageGroups = { "0-17": 0, "18-24": 0, "25-34": 0, "35-44": 0, "45+": 0 };
    const gender = { male: 0, female: 0, other: 0 };
    const interests = {};
    const locations = {};

    for (const u of users) {
      const a = u.age ?? 0;
      if (a <= 17) ageGroups["0-17"]++;
      else if (a <= 24) ageGroups["18-24"]++;
      else if (a <= 34) ageGroups["25-34"]++;
      else if (a <= 44) ageGroups["35-44"]++;
      else ageGroups["45+"]++;

      const g = u.gender || "other";
      gender[g] = (gender[g] || 0) + 1;

      (u.interests || []).forEach(i => (interests[i] = (interests[i] || 0) + 1));
      if (u.location) locations[u.location] = (locations[u.location] || 0) + 1;
    }

    res.json({ ageGroups, gender, interests, locations });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

/* CSV exports */
router.get("/export/tickets.csv", auth, requireRole("admin"), async (req, res) => {
  try {
    const tickets = await Ticket.find().populate("event").populate("user");
    const rows = [["ticketId","userEmail","eventTitle","seatNumber","price","purchaseDate","checkedIn"]];
    for (const t of tickets) {
      rows.push([
        t._id.toString(),
        t.user?.email || "",
        t.event?.title || "",
        t.seatNumber,
        t.event?.price ?? 0,
        t.createdAt ? new Date(t.createdAt).toISOString() : "",
        t.checkedIn ? "yes" : "no"
      ]);
    }
    const csv = rows.map(r => r.map(v => `"${String(v).replace('"','""')}"`).join(",")).join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", 'attachment; filename="tickets.csv"');
    res.send(csv);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/export/users.csv", auth, requireRole("admin"), async (req, res) => {
  try {
    const users = await User.find();
    const rows = [["name","email","role","age","gender","interests","location","createdAt"]];
    for (const u of users) {
      rows.push([
        u.name,
        u.email,
        u.role,
        u.age ?? "",
        u.gender ?? "",
        (u.interests || []).join(";"),
        u.location ?? "",
        u.createdAt ? new Date(u.createdAt).toISOString() : ""
      ]);
    }
    const csv = rows.map(r => r.map(v => `"${String(v).replace('"','""')}"`).join(",")).join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", 'attachment; filename="users.csv"');
    res.send(csv);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

/* XLSX exports */
router.get("/export/users.xlsx", auth, requireRole("admin"), async (req, res) => {
  try {
    const users = await User.find().lean();
    const data = users.map(u => ({
      name: u.name,
      email: u.email,
      role: u.role,
      age: u.age ?? "",
      gender: u.gender ?? "",
      interests: (u.interests || []).join(";"),
      location: u.location ?? "",
      createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : ""
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Users");
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "buffer" });
    res.setHeader("Content-Disposition", "attachment; filename=users.xlsx");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buf);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.get("/export/tickets.xlsx", auth, requireRole("admin"), async (req, res) => {
  try {
    const tickets = await Ticket.find()
      .populate("user", "email")
      .populate("event", "title price")
      .lean();

    const data = tickets.map(t => ({
      ticketId: t._id.toString(),
      userEmail: t.user?.email || "",
      eventTitle: t.event?.title || "",
      seatNumber: t.seatNumber,
      price: t.event?.price ?? 0,
      purchaseDate: t.createdAt ? new Date(t.createdAt).toISOString() : "",
      checkedIn: t.checkedIn ? "yes" : "no"
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Tickets");
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "buffer" });
    res.setHeader("Content-Disposition", "attachment; filename=tickets.xlsx");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buf);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
