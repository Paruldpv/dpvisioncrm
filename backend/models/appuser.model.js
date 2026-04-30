import mongoose from "mongoose";
import User from "./user.model.js";
import { ROLE_USER } from "../constants/roles.js";

const AppUser = User.discriminator(ROLE_USER, new mongoose.Schema({}));

export default AppUser;
