import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import UserData from './Schema/User.js';
import Slot from './Schema/Slots.js';
import Files from './Schema/Files.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 5000;

// Connect MongoDB
mongoose.connect(process.env.ConUrl, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log(" MongoDB Connected Successfully"))
  .catch(err => console.error(" MongoDB Connection Error:", err));


app.use(cors({
  origin: "*",
  methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
  allowedHeaders: "Content-Type,Authorization",
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Ensure uploads folder
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const slotId = req.body.slotId;
    const slotDir = path.join(__dirname, 'uploads', `slot-${slotId}`);
    if (!fs.existsSync(slotDir)) {
      fs.mkdirSync(slotDir, { recursive: true });
    }
    cb(null, slotDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }

});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }

});


// ------------------ USERS ------------------

// Get all users
app.get('/api/users', async (req, res) => {
  const users = await UserData.find();
  res.json(users);
});

// Create new user
app.post('/api/users', async (req, res) => {
  try {
    const { name, role } = req.body;
    const newUser =  await UserData.create({ name, role });
    // await newUser.save();
    res.status(201).json(newUser);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});



app.get('/api/slots', async (req, res) => {
  const slots = await Slot.find().populate("approvers");
  res.json(slots);
});

app.put('/api/slots/:id/approvers', async (req, res) => {
  try {
    const { id } = req.params;
    const { approvers } = req.body;
    const slot = await Slot.findByIdAndUpdate(
      id,
      { approvers },
      { new: true }
    ).populate("approvers");

    if (!slot) return res.status(404).json({ error: "Slot not found" });
    res.json(slot);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});



app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const { slotId, uploadedBy } = req.body;

    const newFile = new Files({
      originalName: req.file.originalname,
      filename: req.file.filename,
      path: req.file.path,
      slotId,
      uploadedBy
    });

    await newFile.save();
    res.status(201).json(newFile);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/files', async (req, res) => {
  const { status, approverId, slotId } = req.query;
  let query = {};

  if (status) query.status = status;
  if (slotId) query.slotId = slotId;

  let files = await Files.find(query).populate("slotId uploadedBy approvedBy");

  if (approverId) {
    const slots = await Slot.find({ approvers: approverId });
    const slotIds = slots.map(s => s._id.toString());
    files = files.filter(file => slotIds.includes(file.slotId._id.toString()));
  }

  res.json(files);
});
// Get files approver can approve
app.get('/api/files/approver/:approverId', async (req, res) => {
  try {
    const { approverId } = req.params;
    const slots = await Slots.find({ approvers: approverId });
    if (!slots.length) {
      return res.json([]);
    }
    const slotIds = slots.map(s => s._id);
    const files = await Files.find({ slotId: { $in: slotIds } })
      .populate("slotId uploadedBy approvedBy");

    res.json(files);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


app.put('/api/files/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, approvedBy, comments } = req.body;

    const file = await Files.findByIdAndUpdate(
      id,
      {
        status,
        approvedBy,
        approvedAt: new Date(),
        comments
      },
      { new: true }
    ).populate("slotId uploadedBy approvedBy");

    if (!file) return res.status(404).json({ error: 'File not found' });
    res.json(file);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete file
app.delete('/api/files/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const file = await Files.findById(id);
    if (!file) return res.status(404).json({ error: 'File not found' });

    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);

    await Files.findByIdAndDelete(id);
    res.json({ message: 'File deleted successfully' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});


// ------------------ SERVER ------------------
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
