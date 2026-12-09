const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const ROOT = __dirname;
const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 3000);
const API_URL = "https://api.weatherapi.com/v1/forecast.json";
const STATIC_FILES = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ["/script.js", ["script.js", "text/javascript; charset=utf-8"]],
]);

function readEnvFile() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return {};

  const values = {};
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || match[1].startsWith("#")) continue;
    values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

const env = readEnvFile();
const apiKey = process.env.WEATHERAPI_KEY || env.WEATHERAPI_KEY;

function sendJson(response, status, data) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(data));
}

async function handleRequest(request, response) {
  if (request.method !== "GET") {
    sendJson(response, 405, { error: "Only GET requests are supported." });
    return;
  }

  const requestUrl = new URL(request.url, `http://${HOST}:${PORT}`);
  if (requestUrl.pathname === "/api/weather") {
    const city = requestUrl.searchParams.get("city")?.trim();
    if (!city || city.length > 120) {
      sendJson(response, 400, { error: "Enter a location up to 120 characters long." });
      return;
    }

    if (!apiKey) {
      sendJson(response, 500, {
        error: "WeatherAPI key is not configured. Add WEATHERAPI_KEY to your local .env file.",
      });
      return;
    }

    const apiRequestUrl = new URL(API_URL);
    apiRequestUrl.search = new URLSearchParams({
      key: apiKey,
      q: city,
      days: "5",
      aqi: "no",
      alerts: "no",
    }).toString();

    try {
      const apiResponse = await fetch(apiRequestUrl);
      const data = await apiResponse.json();
      if (!apiResponse.ok) {
        sendJson(response, apiResponse.status, {
          error: data.error?.message || "WeatherAPI could not load this location.",
        });
        return;
      }
      sendJson(response, 200, data);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown network error.";
      sendJson(response, 502, { error: `Unable to contact WeatherAPI: ${message}` });
    }
    return;
  }

  const staticFile = STATIC_FILES.get(requestUrl.pathname);
  if (!staticFile) {
    sendJson(response, 404, { error: "Not found." });
    return;
  }

  const [fileName, contentType] = staticFile;
  response.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(fs.readFileSync(path.join(ROOT, fileName)));
}

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}

const server = http.createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    const message = error instanceof Error ? error.message : "Unknown server error.";
    if (!response.headersSent) {
      sendJson(response, 500, { error: `Server error: ${message}` });
    } else {
      response.destroy();
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Weather dashboard running at http://${HOST}:${PORT}`);
});
