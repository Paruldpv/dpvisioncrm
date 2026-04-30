import mongoose from "mongoose";
import User from "./user.model.js";
import { ROLE_SUPER_ADMIN } from "../constants/roles.js";

const SuperAdmin = User.discriminator(ROLE_SUPER_ADMIN, new mongoose.Schema({}));

export default SuperAdmin;
