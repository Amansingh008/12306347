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

interface Depot { ID: number; MechanicHours: number; }
interface Vehicle { TaskID: string; Duration: number; Impact: number; }
interface ScheduleResult { depotID: number; mechanicHours: number; selectedTasks: Vehicle[]; totalDuration: number; totalImpact: number; }

function knapsack(vehicles: Vehicle[], capacity: number): Vehicle[] {
  const n = vehicles.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(capacity + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    const { Duration, Impact } = vehicles[i - 1];
    for (let w = 0; w <= capacity; w++) {
      dp[i][w] = dp[i - 1][w];
      if (Duration <= w) {
        dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - Duration] + Impact);
      }
    }
  }
  const selected: Vehicle[] = [];
  let w = capacity;
  for (let i = n; i >= 1; i--) {
    if (dp[i][w] !== dp[i - 1][w]) {
      selected.push(vehicles[i - 1]);
      w -= vehicles[i - 1].Duration;
    }
  }
  return selected;
}

async function fetchDepots(): Promise<Depot[]> {
  await Log("backend", "info", "service", "Fetching depots");
  const res = await axios.get(`${BASE_URL}/depots`, { headers });
  await Log("backend", "info", "service", `Fetched ${res.data.depots.length} depots`);
  return res.data.depots;
}

async function fetchVehicles(): Promise<Vehicle[]> {
  await Log("backend", "info", "service", "Fetching vehicles");
  const res = await axios.get(`${BASE_URL}/vehicles`, { headers });
  await Log("backend", "info", "service", `Fetched ${res.data.vehicles.length} vehicles`);
  return res.data.vehicles;
}

async function scheduleAll(): Promise<ScheduleResult[]> {
  await Log("backend", "info", "controller", "Starting scheduling for all depots");
  const [depots, vehicles] = await Promise.all([fetchDepots(), fetchVehicles()]);
  const results: ScheduleResult[] = [];
  for (const depot of depots) {
    await Log("backend", "debug", "service", `Running knapsack for depot ${depot.ID} with ${depot.MechanicHours} hours`);
    const selected = knapsack(vehicles, depot.MechanicHours);
    const totalDuration = selected.reduce((s, v) => s + v.Duration, 0);
    const totalImpact = selected.reduce((s, v) => s + v.Impact, 0);
    await Log("backend", "info", "service", `Depot ${depot.ID}: impact=${totalImpact}, duration=${totalDuration}/${depot.MechanicHours}`);
    results.push({ depotID: depot.ID, mechanicHours: depot.MechanicHours, selectedTasks: selected, totalDuration, totalImpact });
  }
  await Log("backend", "info", "controller", "Scheduling completed for all depots");
  return results;
}

const app = express();
app.use(express.json());

app.get("/schedule", async (req, res) => {
  await Log("backend", "info", "route", "GET /schedule hit");
  try {
    const results = await scheduleAll();
    res.status(200).json({ success: true, results });
  } catch (err: any) {
    await Log("backend", "error", "handler", `Error: ${err.message}`);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/schedule/:depotId", async (req, res) => {
  const depotId = parseInt(req.params.depotId);
  await Log("backend", "info", "route", `GET /schedule/${depotId} hit`);
  try {
    const [depots, vehicles] = await Promise.all([fetchDepots(), fetchVehicles()]);
    const depot = depots.find((d) => d.ID === depotId);
    if (!depot) {
      res.status(404).json({ success: false, error: "Depot not found" });
      return;
    }
    const selected = knapsack(vehicles, depot.MechanicHours);
    const totalDuration = selected.reduce((s, v) => s + v.Duration, 0);
    const totalImpact = selected.reduce((s, v) => s + v.Impact, 0);
    res.status(200).json({ success: true, depotID: depot.ID, mechanicHours: depot.MechanicHours, selectedTasks: selected, totalDuration, totalImpact });
  } catch (err: any) {
    await Log("backend", "error", "handler", `Error: ${err.message}`);
    res.status(500).json({ success: false, error: err.message });
  }
});

const PORT = 3001;
app.listen(PORT, async () => {
  await Log("backend", "info", "config", `Vehicle Scheduler running on port ${PORT}`);
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Try: GET http://localhost:${PORT}/schedule`);
});