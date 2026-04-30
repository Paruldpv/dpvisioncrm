import mongoose from "mongoose";
import { ALL_ROLES } from "../constants/roles.js";

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    allowedViews: {
      type: [String],
      default: [],
    },
    deniedViews: {
      type: [String],
      default: [],
    },
    googleAuth: {
      accessToken: { type: String, default: "", select: false },
      refreshToken: { type: String, default: "", select: false },
      scope: { type: String, default: "", select: false },
      tokenType: { type: String, default: "", select: false },
      expiryDate: { type: Number, default: 0, select: false },
    },
  },
  { timestamps: true, discriminatorKey: "role" },
);

const User = mongoose.model("User", UserSchema);

export default User;
