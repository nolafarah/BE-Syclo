import sequelize from "./env";

const connect = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();

    return Promise.resolve("Database Connected!");
  } catch (error) {
    return Promise.reject(error);
  }
};

export default connect;
