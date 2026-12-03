# Decathlon Smart Description

An adaptive product page using a React and Vite frontend with a Java Spring Boot REST API.

## Requirements

- Node.js 20.19+ or 22.12+
- Java Development Kit (JDK) 17+
- Maven 3.6.3+

## First-time setup on Windows

1. Install a JDK 17 distribution. If WinGet is available, Microsoft OpenJDK 17 can be installed with `winget install Microsoft.OpenJDK.17`. Check `java -version` and `javac -version`; both should report version 17 or newer. If Java 8 still appears, update `JAVA_HOME` and put `%JAVA_HOME%\bin` before the old Java entry in your `Path`.
2. This workspace includes a project-local Maven 3.10.2 distribution under `.tools`; `mvn.cmd` uses it when available. For a fresh copy without `.tools`, install Apache Maven from the [official Maven installation page](https://maven.apache.org/install.html) and add its `bin` folder to your user `Path`. The launcher will then use the Maven installation on `Path`.
3. Install Node.js from [nodejs.org](https://nodejs.org/en/download) so `npm` is available.
4. Close and reopen PowerShell, then check `java -version`, `javac -version`, `node --version`, `npm --version`, and `.\mvn.cmd -version` from this project folder.

## Run the project

Open two terminals in this folder.

Terminal 1 — Java API (PowerShell, from the project folder):

```powershell
.\mvn.cmd -f backend/pom.xml spring-boot:run
```

Terminal 2 — React page (PowerShell, from the project folder):

```powershell
$env:Path = 'C:\Program Files\nodejs;' + $env:Path
npm install
npm run dev -- --host 127.0.0.1
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Vite forwards `/api` requests to the Java service on port 8080.

## API

- `GET /api/health` — confirms the Java service is running.
- `GET /api/products` — reads the product catalog from the root `products.json` file.
- `POST /api/orders` — validates and creates a demo order. Product totals are calculated from the server catalog; recommended accessories are unpriced.
- `GET /api/orders/{reference}` — retrieves a demo receipt while the Java service is running.

Demo receipts are kept in memory and disappear when the service stops. Checkout does not take payment or save customer details.

## Host with Docker on Render

The root `Dockerfile` builds the Vite frontend and Spring Boot API into one image, so the page and `/api` endpoints share one URL.

1. Push this repository to GitHub.
2. Sign in to Render and connect your GitHub account.
3. Choose **New > Blueprint**, select this repository, and deploy the service from `render.yaml`.
4. Open the `onrender.com` URL shown for the service.

The included free service may pause after inactivity. Demo orders are held in memory and disappear if the service restarts.
