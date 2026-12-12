import cors from "cors";
import express from "express";

import { env } from "./config/env.js";
import { AppError } from "./errors/AppError.js";
import { errorHandler } from "./middlewares/error-handler.js";
import healthRouter from "./routes/health.routes.js";

const app = express();

app.disable("x-powered-by");

app.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, false);
        return;
      }

      if (origin === env.frontendOrigin) {
        callback(null, true);
        return;
      }

      callback(
        new AppError(
          403,
          "ORIGIN_NOT_ALLOWED",
          "허용되지 않은 출처의 요청입니다.",
        ),
      );
    },

    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json({ limit: "10kb" }));
app.use("/api/health", healthRouter);

app.use((_req, _res, next) => {
  next(new AppError(404, "NOT_FOUND", "요청한 경로를 찾을 수 없습니다."));
});

app.use(errorHandler);

export default app;
