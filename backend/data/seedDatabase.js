import Contact from "../models/contact.model.js";
import Deal from "../models/deal.model.js";
import Profile from "../models/profile.model.js";
import Demo from "../models/demo.model.js";
import { initialContacts, initialDeals, initialDemos } from "./seedData.js";
import User from "../models/user.model.js";
import { ROLE_SUPER_ADMIN } from "../constants/roles.js";
import bcrypt from "bcryptjs";

const seedDatabase = async () => {
  const [dealCount, contactCount, demoCount] = await Promise.all([
    Deal.countDocuments(),
    Contact.countDocuments(),
    Demo.countDocuments(),
  ]);

  if (dealCount === 0) {
    await Deal.insertMany(initialDeals);
    console.log("Seeded initial deals");
  }

  if (contactCount === 0) {
    await Contact.insertMany(initialContacts);
    console.log("Seeded initial contacts");
  }

  if (demoCount === 0) {
    await Demo.insertMany(initialDemos);
    console.log("Seeded initial demos");
  }

  const profileCount = await Profile.countDocuments();
  const superAdminCount = await User.countDocuments({ role: ROLE_SUPER_ADMIN });
  if (superAdminCount === 0) {
    const name = (process.env.SUPERADMIN_NAME || "").trim();
    const email = (process.env.SUPERADMIN_EMAIL || "").trim().toLowerCase();
    const password = process.env.SUPERADMIN_PASSWORD || "";

    if (name && email && password) {
      const passwordHash = await bcrypt.hash(password, 10);
      const superAdmin = await User.create({
        name,
        email,
        passwordHash,
        role: ROLE_SUPER_ADMIN,
      });
      console.log("Seeded Super Admin account");

      if (profileCount === 0) {
        await Profile.create({
          userId: superAdmin._id,
          fullName: superAdmin.name,
          role: superAdmin.role,
          email: superAdmin.email,
          phone: "",
          company: "DPVision Analytics",
          location: "",
          bio: "",
          status: "Active",
          photo: "",
        });
        console.log("Seeded Super Admin profile");
      }
    } else {
      console.warn("Super Admin not seeded. Set SUPERADMIN_NAME, SUPERADMIN_EMAIL, and SUPERADMIN_PASSWORD in server/.env.");
    }
  }
};

export default seedDatabase;
