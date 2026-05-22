import "dotenv/config";
import express from "express";
import cors from "cors";
import captionsRouter from "./routes/captions.js";

const app = express();
const PORT = process.env.PORT ?? "3000";

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/", captionsRouter);

app.listen(Number(PORT), () => {
  console.log(`[server] Running on port ${PORT}`);
});
