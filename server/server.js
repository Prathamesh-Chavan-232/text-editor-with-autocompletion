import express from "express";
import { Router } from "./routes/routes";
import cors from "cors";

require("dotenv").config({ path: "./.env" });

const app = express();
app.use(express.json());
app.use(cors());
app.use(Router);
const port = process.env.PORT || "3000";

app.listen(port, async () => {
  console.log(`listening to port ${port}`);
});
