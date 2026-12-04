# Decathlon Smart Description

An adaptive Decathlon product-page prototype built for the **Nuit de l’Info** challenge. The experience changes with the product and the shopper: visitors can explore tennis socks or a gravel bike, tailor product descriptions, get fit and ride guidance, and complete a demo checkout.

**Live demo:** [decathlon-smart-description.onrender.com](https://decathlon-smart-description.onrender.com/)

> The checkout is a demonstration only. It does not charge a payment method or create a real Decathlon order.

## Features

### Product experiences — Challenge Levels 1 and 2

- **Two adaptive product pages:** switch between ARTENGO RS 100 tennis socks and the VAN RYSEL GRVL AF gravel bike. Product-specific images, copy, details, sizing and purchase controls update with the selection.
- **Audience-aware descriptions:** choose beginner, regular participant or technical expert. The main description changes to suit the selected experience level.
- **Benefit-focused copy:** choose a priority such as comfort, resistance, everyday value, control or adventure. Supporting copy updates to explain the selected benefit.
- **Product information:** the socks page presents pack contents, composition, reinforcement, care and size options. The bike page presents frame, fork, drivetrain, brakes, tyres, weight and frame sizes.
- **Sock size finder:** enter an EU shoe size to get the matching sock range.
- **Ride planner for the bike:** select a gravel loop, first bikepacking trip or longer mixed-surface route. Each ride changes the route guidance and suggested accessories.
- **Accessory suggestions:** add recommended ride accessories to the bag. They are marked as unpriced and are excluded from the demo subtotal.
- **Bike care and repair guidance:** practical before-ride and after-ride care tips, plus a note to check local workshop availability with a Decathlon store.

### Accessibility — Challenge Level 3

- **High-contrast mode** for stronger text and control contrast.
- **Focus view** to reduce surrounding visual distractions.
- **Adjustable text size:** standard, large or largest.
- **Preference persistence:** accessibility choices are saved in the browser using local storage.
- **Read-aloud control:** uses the browser’s speech synthesis voice to read the current product description when available.
- **Accessible interaction structure:** labelled controls and dialogs, keyboard-operable native controls, status announcements for actions, and a skip link to product details.

### Adaptive descriptions — Challenge Level 4

- The description is assembled from the selected product’s audience copy and selected benefit copy.
- Changing the product, audience or priority updates the message immediately, without reloading the page.
- A “How is this tailored?” explanation makes the current audience and priority visible to the shopper.
- The bike experience adapts further with ride-specific guidance and recommendations.

### Bag and demo checkout

- Add the selected product with its chosen size/frame option and quantity.
- Open the shopping bag, increase or decrease quantities, remove a line, continue shopping or proceed to checkout.
- Prices and subtotals are shown in euros. The API calculates the order total from the server-side product catalog; accessories without a reference price do not add to the total.
- Submit the demo checkout to the Java API and receive a confirmation reference and receipt total.
- Look up a receipt by its reference while the backend process is running.
- The form values are used to submit the demo request but are not included in the receipt. Orders are kept in memory and are cleared when the service restarts.

## Technology

- **Frontend:** React 19 and Vite 8
- **Backend:** Java 17 and Spring Boot 3.5
- **Communication:** REST endpoints served from the same origin in production; Vite forwards `/api` to `localhost:8080` during local development.
- **Production packaging:** multi-stage Docker build compiles the Vite site and Spring Boot JAR into a single image.
- **Hosting:** Render web service configured by `render.yaml`.

## Run locally on Windows

### Requirements

- Node.js 20.19+ or 22.12+
- JDK 17+
- Maven 3.6.3+ (the included `mvn.cmd` uses the project-local Maven under `.tools` when it is present)

### Start the backend

Open PowerShell in the project folder and run:

```powershell
.\mvn.cmd -f backend/pom.xml spring-boot:run
```

The Spring Boot API listens on port `8080` by default.

### Start the frontend

Open a second PowerShell window in the project folder and run:

```powershell
npm install
npm run dev -- --host 127.0.0.1
```

Open the local URL printed by Vite, usually `http://localhost:5173`. Vite forwards `/api` requests to the Java API on port 8080.

## REST API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns the service health status. |
| `GET` | `/api/products` | Returns the product catalog used by the frontend. |
| `POST` | `/api/orders` | Validates a demo checkout request, calculates its total and returns a receipt. |
| `GET` | `/api/orders/{reference}` | Returns a receipt created during the current backend process, or `404` if it is not found. |

Example order body:

```json
{
  "customer": {
    "fullName": "Demo User",
    "email": "demo@example.invalid",
    "address": "1 Demo Street",
    "city": "Demo City",
    "postalCode": "00000"
  },
  "items": [
    {
      "productId": "artengo-socks",
      "name": "RS 100 Tennis Socks",
      "variant": "3-pair pack · size 35–38",
      "quantity": 1
    }
  ]
}
```

Product prices are taken from the server catalog rather than trusted from the browser. The demo has no payment provider, database, or persistent order storage.

## Deploy with Docker on Render

The repository includes a multi-stage `Dockerfile` and a Render Blueprint (`render.yaml`). The image builds the Vite frontend, packages it with Spring Boot, and serves both the page and API from one service URL. Render supplies the `PORT` value used by Spring Boot.

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and select `yassineksous2-cmyk/decathlon-smart-description`.
3. Review the service and keep the **Free** plan for a no-cost demo, then deploy the Blueprint. No environment variables are required.
4. Open the service’s `.onrender.com` URL.

The live demo is currently at [https://decathlon-smart-description.onrender.com/](https://decathlon-smart-description.onrender.com/). Render’s free instance may spin down after inactivity, making the first request after a pause take longer. Orders are in memory and will not survive a service restart.

## Project structure

```text
.
├── backend/                 Spring Boot API and Maven configuration
├── public/image/            Product images served by Vite and packaged for production
├── src/                     React application
├── products.json            Shared product catalog and adaptive copy
├── Dockerfile               Frontend + backend production image
├── render.yaml              Render deployment Blueprint
├── vite.config.js           React plugin and local /api proxy
└── mvn.cmd                  Windows Maven launcher
```
