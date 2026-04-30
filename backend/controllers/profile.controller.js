import Profile from "../models/profile.model.js";
import User from "../models/user.model.js";

const buildDefaultProfile = (user) => ({
  userId: user._id,
  fullName: user.name,
  role: user.role,
  email: user.email,
  phone: "",
  company: "DPVision Analytics",
  location: "",
  bio: "",
  status: "Active",
  photo: "",
});

const getOrCreateProfile = async (user) => {
  let profile = await Profile.findOne({ userId: user._id });
  if (!profile) {
    profile = await Profile.create(buildDefaultProfile(user));
  } else if (profile.email !== user.email || profile.role !== user.role || profile.fullName !== user.name) {
    profile.email = user.email;
    profile.role = user.role;
    profile.fullName = user.name;
    await profile.save();
  }
  return profile;
};

export const getProfile = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    const profile = await getOrCreateProfile(user);
    return res.status(200).json({ profile });
  } catch (error) {
    console.error("Error fetching profile:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    const profile = await getOrCreateProfile(user);
    const updates = {};

    const stringFields = ["fullName", "phone", "company", "location", "bio", "photo"];
    for (const field of stringFields) {
      if (req.body[field] !== undefined) {
        updates[field] = String(req.body[field] || "").trim();
      }
    }

    if (req.body.status !== undefined) {
      const allowedStatuses = ["Active", "Inactive", "Away"];
      if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({ message: "Invalid profile status" });
      }
      updates.status = req.body.status;
    }

    Object.assign(profile, updates);
    if (updates.fullName && updates.fullName !== user.name) {
      await User.findByIdAndUpdate(user._id, { name: updates.fullName });
    }
    await profile.save();

    return res.status(200).json({ profile });
  } catch (error) {
    console.error("Error updating profile:", error);
    return res.status(500).json({ message: "Server error" });
  }
};
