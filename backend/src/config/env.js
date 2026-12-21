const path = require("node:path");
const dotenv = require("dotenv");
const { z } = require("zod");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const jwtExpirySchema = z.string().regex(/^[1-9]\d*[smhd]$/, {
  message: "must be a positive duration such as 30m or 7d",
});

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MONGODB_URI: z
      .string()
      .default("mongodb://127.0.0.1:27017/pulseWatcher")
      .refine((value) => {
        try {
          return ["mongodb:", "mongodb+srv:"].includes(new URL(value).protocol);
        } catch {
          return false;
        }
      }, "must be a valid mongodb:// or mongodb+srv:// URI"),
    JWT_SECRET: z
      .string({
        required_error: "is required; configure it in backend/.env",
      })
      .min(32, "must be at least 32 characters long"),
    JWT_EXPIRES_IN: jwtExpirySchema.default("7d"),
    CLIENT_ORIGIN: z.string().url().default("http://localhost:5173"),
    COOKIE_SECURE: z.enum(["true", "false"]).optional(),
    CHECK_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .min(1000)
      .max(60000)
      .default(10000),
    ALLOW_PRIVATE_TARGETS: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    SMTP_HOST: z.string().default(""),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
    SMTP_USER: z.string().default(""),
    SMTP_PASS: z.string().default(""),
    SMTP_FROM: z.string().default("PulseWatch <alerts@localhost>"),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === "production" && !process.env.MONGODB_URI) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["MONGODB_URI"],
        message: "is required in production",
      });
    }
  })
  .superRefine((values, context) => {
    if (values.ALLOW_PRIVATE_TARGETS && values.NODE_ENV === "production") {
      context.addIssue({
        code: "custom",
        path: ["ALLOW_PRIVATE_TARGETS"],
        message: "must be false in production",
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map(
      (issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`,
    )
    .join("; ");
  throw new Error(`Invalid environment configuration: ${issues}`);
}

const { JWT_EXPIRES_IN, ...values } = parsed.data;
const [, amount, unit] = JWT_EXPIRES_IN.match(/^([1-9]\d*)([smhd])$/);
const millisecondsPerUnit = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };

module.exports = Object.freeze({
  ...values,
  COOKIE_SECURE:
    values.COOKIE_SECURE === undefined
      ? values.NODE_ENV === "production"
      : values.COOKIE_SECURE === "true",
  JWT_EXPIRES_IN,
  JWT_COOKIE_MAX_AGE_MS: Number(amount) * millisecondsPerUnit[unit],
});
