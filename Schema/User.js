import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  role: {
    type: String,
    enum: ["user", "approver", "admin"],
    default: "user"
  }
});

export default mongoose.model("UserData", userSchema, "Uploads"); 
