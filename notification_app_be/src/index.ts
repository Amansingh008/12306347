import axios from "axios";
import express from "express";

const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJhbWFuLnNpbmdoMjM0QGxwdS5pbiIsImV4cCI6MTc3ODc2MDgzNCwiaWF0IjoxNzc4NzU5OTM0LCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiMDYxYmFiOTItNmM3Mi00YWZmLWJkNTItMGE2MTM4NWQ5NTBkIiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoiYW1hbiBzaW5naCIsInN1YiI6ImU2NGY2ZjZmLTJmNmUtNGI2Yy04OGYwLTNhNGUzZTQ4NTE0YSJ9LCJlbWFpbCI6ImFtYW4uc2luZ2gyMzRAbHB1LmluIiwibmFtZSI6ImFtYW4gc2luZ2giLCJyb2xsTm8iOiIxMjMwNjM0NyIsImFjY2Vzc0NvZGUiOiJUUnZaV3EiLCJjbGllbnRJRCI6ImU2NGY2ZjZmLTJmNmUtNGI2Yy04OGYwLTNhNGUzZTQ4NTE0YSIsImNsaWVudFNlY3JldCI6ImhwZ0VocUtKdVFrQXJIcUgifQ.zNB7xHmJ0Vfz42PZtwfGCpfyDIDdclk4gPnxoQfOoiA";

const BASE_URL = "http://4.224.186.213/evaluation-service";
const headers = {
  Authorization: `Bearer ${TOKEN}`,
  "Content-Type": "application/json",
};

async function Log(stack: "backend" | "frontend", level: "debug" | "info" | "warn" | "error" | "fatal", pkg: string, message: string): Promise<void> {
  try {
    await axios.post(`${BASE_URL}/logs`, { stack, level, package: pkg, message }, { headers });
  } catch (_) {}
}

interface Notification {
  ID: string;
  Type: "Placement" | "Result" | "Event";
  Message: string;
  Timestamp: string;
}

const TYPE_WEIGHT: Record<string, number> = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

async function fetchNotifications(): Promise<Notification[]> {
  await Log("backend", "info", "service", "Fetching notifications from evaluation service");
  try {
    const res = await axios.get(`${BASE_URL}/notifications`, { headers });
    await Log("backend", "info", "service", `Fetched ${res.data.notifications.length} notifications`);
    return res.data.notifications;
  } catch (err: any) {
    await Log("backend", "error", "service", `Failed to fetch notifications: ${err.message}`);
    throw err;
  }
}

function sortByPriority(notifications: Notification[]): Notification[] {
  return [...notifications].sort((a, b) => {
    const weightDiff = (TYPE_WEIGHT[b.Type] || 0) - (TYPE_WEIGHT[a.Type] || 0);
    if (weightDiff !== 0) return weightDiff;
    return new Date(b.Timestamp).getTime() - new Date(a.Timestamp).getTime();
  });
}

async function getTopN(n: number = 10): Promise<Notification[]> {
  await Log("backend", "info", "controller", `Getting top ${n} priority notifications`);
  const all = await fetchNotifications();
  const sorted = sortByPriority(all);
  const topN = sorted.slice(0, n);
  await Log("backend", "info", "controller", `Returning top ${topN.length} notifications`);
  return topN;
}

const app = express();
app.use(express.json());

app.get("/notifications", async (req, res) => {
  await Log("backend", "info", "route", "GET /notifications hit");
  try {
    const all = await fetchNotifications();
    const sorted = sortByPriority(all);
    res.status(200).json({ success: true, total: sorted.length, notifications: sorted });
  } catch (err: any) {
    await Log("backend", "error", "handler", `Error: ${err.message}`);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/notifications/top", async (req, res) => {
  await Log("backend", "info", "route", "GET /notifications/top hit");
  try {
    const topN = await getTopN(10);
    res.status(200).json({ success: true, count: topN.length, notifications: topN });
  } catch (err: any) {
    await Log("backend", "error", "handler", `Error: ${err.message}`);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/notifications/top/:n", async (req, res) => {
  const n = parseInt(req.params.n) || 10;
  await Log("backend", "info", "route", `GET /notifications/top/${n} hit`);
  try {
    const topN = await getTopN(n);
    res.status(200).json({ success: true, count: topN.length, notifications: topN });
  } catch (err: any) {
    await Log("backend", "error", "handler", `Error: ${err.message}`);
    res.status(500).json({ success: false, error: err.message });
  }
});

const PORT = 3002;
app.listen(PORT, async () => {
  await Log("backend", "info", "config", `Notification app running on port ${PORT}`);
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Try: GET http://localhost:${PORT}/notifications/top`);
});