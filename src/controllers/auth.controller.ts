import { Request, Response } from "express";
import * as Yup from "yup";
import User from "../models/user.model";
import { Op } from "sequelize";
import { encrypt } from "../config/encryption";
import { generateToken } from "../config/jwt";
import { UserRequest } from "../middlewares/auth.middleware";

type Register = {
  fullname: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: "user" | "mitra" | "admin";
};

type Login = {
  identifier: string;
  password: string;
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
    /**
     #swagger.tags = ["Auth"]
     */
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

  async login(req: Request, res: Response) {
    /**
     #swagger.tags = ["Auth"]
     #swagger.requestBody = {
      required: true,
      schema: {$ref: "#/components/schemas/LoginRequest"}
     }
    */
    const { identifier, password } = req.body as unknown as Login;
    try {
      const userByIdentifier = await User.findOne({
        where: {
          [Op.or]: [
            {
              email: identifier,
            },
            {
              username: identifier,
            },
          ],
        },
      });

      if (!userByIdentifier) {
        return res.status(403).json({
          message: "User not found",
          data: null,
        });
      }

      const validatePassword: boolean =
        encrypt(password) === userByIdentifier?.password;

      if (!validatePassword) {
        return res.status(403).json({
          message: "User not found",
          data: null,
        });
      }

      const token = generateToken({
        id: userByIdentifier.id,
        role: userByIdentifier.role,
      });

      res.status(200).json({
        message: "Login Success!",
        data: token,
      });
    } catch (error) {
      const err = error as unknown as Error;
      res.status(400).json({
        message: err.message,
        data: null,
      });
    }
  },

  async me(req: UserRequest, res: Response) {
    /**
     #swagger.tags = ["Auth"]
     #swagger.security = [{
        "bearerAuth": []
      }]
     */
    try {
      const user = req.user;
      const result = await User.findByPk(user?.id);

      res.status(200).json({
        message: "Success get user profile!",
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
