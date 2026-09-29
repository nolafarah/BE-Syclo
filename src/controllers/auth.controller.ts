import { Request, Response } from "express";
import * as Yup from "yup";
import User from "../models/user.model";

type Register = {
  fullname: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: "user" | "mitra" | "admin";
};

const registerValidation = Yup.object({
  fullname: Yup.string().required(),
  username: Yup.string().required(),
  email: Yup.string().email().required(),
  password: Yup.string().min(6).required(),
  confirmPassword: Yup.string().oneOf(
    [Yup.ref("password"), ""],
    "Password not match",
  ),
});

export default {
  async register(req: Request, res: Response) {
    const { fullname, username, email, password, confirmPassword, role } =
      req.body as unknown as Register;

    try {
      await registerValidation.validate({
        fullname,
        username,
        email,
        password,
        confirmPassword,
        role,
      });

      const result = await User.create({
        fullname,
        username,
        email,
        password,
      });

      res.status(200).json({
        message: "Registration Success!",
        data: result,
      });
    } catch (error) {
      const err = error as unknown as Error;
      res.status(400).json({
        message: err.message,
        data: null,
      });
    }
  },
};
