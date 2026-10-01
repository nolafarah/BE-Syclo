import { DataTypes } from "sequelize";
import User from "../models/user.model";
import jwt from "jsonwebtoken";
import { SECRET } from "./env";

export interface UserToken {
  id: number;
  role: string;
}

export const generateToken = (user: UserToken): string => {
  const token = jwt.sign(user, SECRET, {
    expiresIn: "1h",
  });
  return token;
};

export const getUserData = (token: string) => {
    const user = jwt.verify(token, SECRET) as UserToken;
    return user;
};
