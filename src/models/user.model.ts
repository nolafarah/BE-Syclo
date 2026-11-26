import {
  DataTypes,
  Model,
  InferAttributes,
  InferCreationAttributes,
  CreationOptional,
} from "sequelize";
import sequelize from "../config/env";
import { encrypt } from "../config/encryption";
import { sendMail, renderMailHtml } from "../config/mail/mail";
import { CLIENT_HOST, EMAIL_SMTP_USER } from "../config/env";

class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<number>;
  declare fullname: string;
  declare username: string;
  declare email: string;
  declare password: string;
  declare role: CreationOptional<"user" | "mitra" | "admin">;
  declare avatar: CreationOptional<string | null>;
  declare isActive: CreationOptional<boolean>;
  declare activationToken: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;

  toJSON() {
  const { password, activationToken, ...user } = this.get();
  return user;
  }
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    fullname: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    username: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM("user", "mitra", "admin"),
      allowNull: false,
      defaultValue: "user",
    },
    avatar: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: "user.jpg",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    activationToken: {
      type: DataTypes.STRING,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: "User",
    tableName: "users",
    timestamps: true,
    hooks: {
      beforeSave: async (user) => {
        if (user.changed("password")) {
          user.password = encrypt(user.password);
        }
      },
      afterCreate: async (user) => {
        try {
          const userId = user.getDataValue("id");
          const token = encrypt(String(user.id));
          await user.update({ activationToken: token }, { hooks: false });

          console.log("Send Email to", user.email);

          const contentMail = await renderMailHtml("registration-success.ejs", {
            username: user.username,
            fullname: user.fullname,
            email: user.email,
            createdAt: user.createdAt,
            activationLink: `${CLIENT_HOST}/auth/activation?code=${encodeURIComponent(token)}`,
          });

          await sendMail({
            from: EMAIL_SMTP_USER,
            to: user.email,
            subject: "Aktivasi Akun Anda",
            html: contentMail,
          });
        } catch (error) {
          console.log(error);
        }
      },
    },
  },
);

export default User;
