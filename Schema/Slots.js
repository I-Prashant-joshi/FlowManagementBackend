import mongoose from "mongoose";

const slotSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: String,
    approvers: [{ type: mongoose.Schema.Types.ObjectId, ref: "UserData" }],
  },
  { timestamps: true }
);

export default mongoose.model("Slots", slotSchema);
