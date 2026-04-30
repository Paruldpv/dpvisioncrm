import mongoose from "mongoose";

const ContactSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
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
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    projectName: {
      type: String,
      default: "",
      trim: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    lastContacted: {
      type: String,
      default: "",
      trim: true,
    },
    leadSource: {
      type: String,
      enum: ["Meta", "WhatsApp", "Direct", "LinkedIn", "Referral"],
      default: "Direct",
    },
    status: {
      type: String,
      enum: ["Active", "Inactive", "Pending"],
      default: "Pending",
    },
    lastMessage: {
      type: String,
      default: "",
      trim: true,
    },
    gstNumber: {
      type: String,
      default: "",
      trim: true,
    },
    address: {
      type: String,
      default: "",
      trim: true,
    },
    assignedTo: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { timestamps: true },
);

const Contact = mongoose.model("Contact", ContactSchema);
export default Contact;
