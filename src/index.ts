import "dotenv/config";
import os, { type NetworkInterfaceInfo } from "node:os";
import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import captionsRouter from "./routes/captions.js";

const app = express();
const PORT = process.env.PORT ?? "3000";
const HOST = process.env.HOST ?? "0.0.0.0";

app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use(express.static("public"));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/", captionsRouter);

const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (err?.type === "entity.too.large") {
    res.status(413).json({
      error: "That image is too large. Try a smaller photo or take a new one.",
    });
    return;
  }
  next(err);
};

app.use(errorHandler);

function getLanUrls(port: string): string[] {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter((address): address is NetworkInterfaceInfo => {
      if (!address) return false;
      return address.family === "IPv4" && !address.internal;
    })
    .map((address) => `http://${address.address}:${port}`);
}

app.listen(Number(PORT), HOST, () => {
  console.log(`[server] Local: http://localhost:${PORT}`);
  console.log(`[server] Android emulator: http://10.0.2.2:${PORT}`);
  for (const url of getLanUrls(PORT)) {
    console.log(`[server] Phone on same Wi-Fi: ${url}`);
  }
});
