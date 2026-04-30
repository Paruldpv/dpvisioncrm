import mongoose from "mongoose";
import User from "./user.model.js";
import { ROLE_HR } from "../constants/roles.js";

const HR = User.discriminator(ROLE_HR, new mongoose.Schema({}));

export default HR;
