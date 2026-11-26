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
  password: Yup.string()
    .required()
    .min(6, "Password must be at least 6 characters")
    .test(
      "at-least-one-uppercase-letter",
      "Contains at least one uppercase letter",
      (value) => {
        if (!value) return false;
        const regex = /^(?=.*[A-Z])/;
        return regex.test(value);
      },
    )
    .test("at-least-one-number", "Contains at least one number", (value) => {
      if (!value) return false;
      const regex = /^(?=.*\d)/;
      return regex.test(value);
    }),
  confirmPassword: Yup.string().oneOf(
    [Yup.ref("password"), ""],
    "Password not match",
  ),
});

export default {
  async register(req: Request, res: Response) {
    /**
     #swagger.tags = ["Auth"]
     #swagger.requestBody = {
      required: true,
      schema: {$ref: "#/components/schemas/RegisterRequest"}
     }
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
          isActive: true,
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

  async activation(req: Request, res: Response) {
    /**
     #swagger.tags = ['Auth']
     #swagger.requestBody = {
      required: true,
      schema: {$ref: '#/components/schemas/ActivationRequest'}
     }
     */
    try {
      const { code } = req.body as { code: string };

      const user = await User.findOne({
        where: {
          activationToken: code,
        },
      });
      if (!user) {
        return res.status(404).json({
          message: "Invalid or expired activation code.",
          data: null,
        });
      }

      await user.update({
        isActive: true,
      });
      res.status(200).json({
        message: "User Successfully Activated.",
        data: user,
      });
      } catch (error) {
      const err = error as unknown as Error;
      res.status(400).json({
        message: err.message,
        data: null,
      });
    }
  }
};
