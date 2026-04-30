import mongoose from "mongoose";
import User from "./user.model.js";
import { ROLE_ADMIN } from "../constants/roles.js";

const Admin = User.discriminator(ROLE_ADMIN, new mongoose.Schema({}));

export default Admin;
