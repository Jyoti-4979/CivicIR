const express = require("express");
const Issue = require("../models/Issue");
const { auth, adminOnly } = require("../middleware/auth");

const router = express.Router();

// CREATE ISSUE (logged in user)
router.post("/", auth, async (req, res) => {
  try {
    const issue = new Issue({
      type: req.body.type,
      description: req.body.description,
      state: req.body.state,
      city: req.body.city,
      address: req.body.address,
      image: req.body.image || null,
      userId: req.user.id
    });

    await issue.save();
    res.status(201).json(issue);
  } catch (err) {
    console.error("Create issue error:", err.message);
    res.status(500).json({ message: "Failed to create issue" });
  }
});

// GET OWN ISSUES (logged in user)
router.get("/my", auth, async (req, res) => {
  try {
    const issues = await Issue.find({ userId: req.user.id }).sort({ date: -1 });
    res.json(issues);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch issues" });
  }
});

// GET ALL ISSUES (admin only)
router.get("/", auth, adminOnly, async (req, res) => {
  try {
    const issues = await Issue.find().sort({ date: -1 });
    res.json(issues);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch issues" });
  }
});

// UPDATE STATUS (admin only)
router.patch("/:id/status", auth, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Pending", "Resolved"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }
    const issue = await Issue.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    res.json(issue);
  } catch (err) {
    res.status(500).json({ message: "Failed to update status" });
  }
});

// DELETE ISSUE (admin only)
router.delete("/:id", auth, adminOnly, async (req, res) => {
  try {
    await Issue.findByIdAndDelete(req.params.id);
    res.json({ message: "Issue deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete issue" });
  }
});

module.exports = router;