import express from "express";
import bodyParser from "body-parser";
import router from "./routes/api";
import db from "./config/db";

async function init() {
  try {
    const result = await db();
    console.log("Database Status: ", result);

    const app = express();
    const PORT = 3100;

    app.use(bodyParser.json());
    app.use("/api", router);

    app.listen(PORT, () => {
      console.log(`Server is running on https://localhost:${PORT}`);
    });
  } catch (error) {
    console.log(error);
  }
}

init();