import mongoose from "mongoose";

const fileSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    filename: { type: String, required: true },
    path: { type: String, required: true },
    slotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Slots",
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserData",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "UserData",
      default: null,
    },
    approvedAt: { type: Date, default: null },
    comments: { type: String, default: "" },
  },
  { timestamps: true }
  
);

export default mongoose.model("Files", fileSchema);
