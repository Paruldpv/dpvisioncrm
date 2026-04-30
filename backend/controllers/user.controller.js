import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import {
  ROLE_ADMIN,
  ROLE_HR,
  ROLE_SALES,
  ROLE_SUPER_ADMIN,
  ROLE_USER,
} from "../constants/roles.js";
import { ACCESS_KEYS } from "../constants/access.js";

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const allowedCreateRolesFor = (creatorRole) => {
  if (creatorRole === ROLE_SUPER_ADMIN) {
    return [ROLE_SUPER_ADMIN, ROLE_ADMIN, ROLE_SALES, ROLE_HR, ROLE_USER];
  }
  if (creatorRole === ROLE_ADMIN) {
    return [ROLE_SALES, ROLE_HR, ROLE_USER];
  }
  return [];
};

const validAccessKeys = new Set(Object.values(ACCESS_KEYS));
const normalizeViews = (value) =>
  Array.isArray(value)
    ? value
        .map((entry) => String(entry || "").trim())
        .filter((entry) => entry && validAccessKeys.has(entry))
    : [];

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdBy: user.createdBy || null,
  allowedViews: user.allowedViews || [],
  deniedViews: user.deniedViews || [],
  createdAt: user.createdAt || null,
  updatedAt: user.updatedAt || null,
});

export const createUser = async (req, res) => {
  try {
    const creator = req.user;
    const { name, email, password, role, allowedViews, deniedViews } = req.body;
    const normalizedEmail = normalizeEmail(email);
    const desiredRole = String(role || "").trim();

    if (!creator) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!name || !normalizedEmail || !password || !desiredRole) {
      return res.status(400).json({ message: "name, email, password, and role are required" });
    }

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({ message: "Invalid email address" });
    }

    const allowedRoles = allowedCreateRolesFor(creator.role);
    if (!allowedRoles.includes(desiredRole)) {
      return res.status(403).json({ message: "Not allowed to create this role" });
    }

    if (String(password).length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const existing = await User.findOne({ email: normalizedEmail }).lean();
    if (existing) {
      return res.status(409).json({ message: "Email already in use" });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role: desiredRole,
      createdBy: creator._id,
      allowedViews: normalizeViews(allowedViews),
      deniedViews: normalizeViews(deniedViews),
    });

    return res.status(201).json({ user: sanitizeUser(user) });
  } catch (error) {
    console.error("Create user error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const listUsers = async (req, res) => {
  try {
    const creator = req.user;
    if (!creator) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (creator.role === ROLE_SALES) {
      const salesUsers = await User.find({ role: ROLE_SALES })
        .sort({ createdAt: -1 })
        .lean();
      return res.status(200).json({ users: salesUsers.map(sanitizeUser) });
    }

    const allowedRoles = allowedCreateRolesFor(creator.role);
    const users = await User.find({ role: { $in: allowedRoles } })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ users: users.map(sanitizeUser) });
  } catch (error) {
    console.error("List users error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateUser = async (req, res) => {
  try {
    const editor = req.user;
    if (!editor) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const { id } = req.params;
    const { name, email, role, allowedViews, deniedViews } = req.body;
    const updates = {};

    if (name !== undefined) {
      updates.name = String(name).trim();
    }

    if (email !== undefined) {
      const normalizedEmail = normalizeEmail(email);
      if (!emailPattern.test(normalizedEmail)) {
        return res.status(400).json({ message: "Invalid email address" });
      }
      const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: id } }).lean();
      if (existing) {
        return res.status(409).json({ message: "Email already in use" });
      }
      updates.email = normalizedEmail;
    }

    if (role !== undefined) {
      const desiredRole = String(role).trim();
      const allowedRoles = allowedCreateRolesFor(editor.role);
      if (!allowedRoles.includes(desiredRole)) {
        return res.status(403).json({ message: "Not allowed to assign this role" });
      }
      updates.role = desiredRole;
    }

    if (allowedViews !== undefined) {
      updates.allowedViews = normalizeViews(allowedViews);
    }
    if (deniedViews !== undefined) {
      updates.deniedViews = normalizeViews(deniedViews);
    }

    const user = await User.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ user: sanitizeUser(user) });
  } catch (error) {
    console.error("Update user error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateUserPassword = async (req, res) => {
  try {
    const editor = req.user;
    if (!editor) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const { id } = req.params;
    const { newPassword } = req.body;
    if (!newPassword) {
      return res.status(400).json({ message: "newPassword is required" });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const user = await User.findById(id).select("+passwordHash");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const allowedRoles = allowedCreateRolesFor(editor.role);
    if (!allowedRoles.includes(user.role) && user._id.toString() !== editor._id.toString()) {
      return res.status(403).json({ message: "Not allowed to update this user's password" });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    await user.save();
    return res.status(200).json({ message: "Password updated" });
  } catch (error) {
    console.error("Update user password error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const editor = req.user;
    if (!editor) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (editor.role !== ROLE_SUPER_ADMIN) {
      return res.status(403).json({ message: "Only Super Admin can delete users" });
    }

    const { id } = req.params;
    if (String(editor._id) === String(id)) {
      return res.status(400).json({ message: "Super Admin cannot delete the current signed-in user" });
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ message: "User deleted" });
  } catch (error) {
    console.error("Delete user error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
