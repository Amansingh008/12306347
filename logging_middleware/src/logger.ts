import axios from "axios";

const BASE_URL = "http://4.224.186.213/evaluation-service/logs";
const ACCESS_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJhbWFuLnNpbmdoMjM0QGxwdS5pbiIsImV4cCI6MTc3ODc2MDgzNCwiaWF0IjoxNzc4NzU5OTM0LCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiMDYxYmFiOTItNmM3Mi00YWZmLWJkNTItMGE2MTM4NWQ5NTBkIiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoiYW1hbiBzaW5naCIsInN1YiI6ImU2NGY2ZjZmLTJmNmUtNGI2Yy04OGYwLTNhNGUzZTQ4NTE0YSJ9LCJlbWFpbCI6ImFtYW4uc2luZ2gyMzRAbHB1LmluIiwibmFtZSI6ImFtYW4gc2luZ2giLCJyb2xsTm8iOiIxMjMwNjM0NyIsImFjY2Vzc0NvZGUiOiJUUnZaV3EiLCJjbGllbnRJRCI6ImU2NGY2ZjZmLTJmNmUtNGI2Yy04OGYwLTNhNGUzZTQ4NTE0YSIsImNsaWVudFNlY3JldCI6ImhwZ0VocUtKdVFrQXJIcUgifQ.zNB7xHmJ0Vfz42PZtwfGCpfyDIDdclk4gPnxoQfOoiA";
type Stack = "backend" | "frontend";
type Level = "debug" | "info" | "warn" | "error" | "fatal";
type Package =
  | "cache"
  | "controller"
  | "cron_job"
  | "db"
  | "domain"
  | "handler"
  | "repository"
  | "route"
  | "service"
  | "api"
  | "component"
  | "hook"
  | "page"
  | "state"
  | "style"
  | "auth"
  | "config"
  | "middleware"
  | "utils";

// Main reusable Log function
export async function Log(
  stack: Stack,
  level: Level,
  pkg: Package,
  message: string
): Promise<void> {
  try {
    const response = await axios.post(
      BASE_URL,
      {
        stack,
        level,
        package: pkg,
        message,
      },
      {
        headers: {
          Authorization: `Bearer ${ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );
    console.log(`[LOG SENT] ${level.toUpperCase()} - ${message} | logID: ${response.data.logID}`);
  } catch (error: any) {
    console.error(`[LOG FAILED] Could not send log: ${error.message}`);
  }
}
