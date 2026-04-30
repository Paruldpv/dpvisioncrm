import mongoose from "mongoose";
import User from "./user.model.js";
import { ROLE_SALES } from "../constants/roles.js";

const Sales = User.discriminator(ROLE_SALES, new mongoose.Schema({}));

export default Sales;
