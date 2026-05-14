import { Log } from "./index";

async function testLogging() {
  console.log("Testing Logging Middleware...\n");

  // Test 1: info log
  await Log("backend", "info", "config", "Logging middleware initialized successfully");

  // Test 2: debug log
  await Log("backend", "debug", "route", "Test route hit during middleware validation");

  // Test 3: error log
  await Log("backend", "error", "handler", "Test error: received string, expected number");

  // Test 4: warn log
  await Log("backend", "warn", "db", "Database connection pool running low");

  // Test 5: fatal log
  await Log("backend", "fatal", "db", "Critical database connection failure");

  console.log("\nAll test logs sent!");
}

testLogging();
