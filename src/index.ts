import express from "express";
import bodyParser from "body-parser";
import router from "./routes/api";
import db from "./config/db";
import docs from "./docs/route";
import cors from "cors";

async function init() {
  try {
    const result = await db();
    console.log("Database Status: ", result);

    const app = express();
    const PORT = 3100;

    app.get("/", (req, res) => {
      res.status(200).json({
        message: "Server is running",
        data: null,
      });
    });

    app.use(cors());
    
    app.use(bodyParser.json());
    app.use("/api", router);

    docs(app);

    app.listen(PORT, () => {
      console.log(`Server is running on https://localhost:${PORT}`);
    });
  } catch (error) {
    console.log(error);
  }
}

init();
