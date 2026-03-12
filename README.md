# FlowChat

**FlowChat** is a conversational Business Intelligence (BI) platform that converts natural language queries into interactive data dashboards in real time. Users can simply ask questions about their data in plain English and instantly receive visual insights without writing SQL or using complex BI tools.

Powered by an AI-driven backend and a responsive frontend, FlowChat interprets user intent, generates database queries, retrieves data, and automatically selects appropriate visualizations to build a dynamic dashboard.

Designed for non-technical decision makers such as executives and business managers, FlowChat makes data exploration simple, enabling faster insights and more accessible business intelligence.

---

# 🛠 Prerequisites

Before starting, ensure you have the following installed:

* Node.js (v16+)
* Python 3.10+
* Docker & Docker Compose
* Git

---

# 🚀 Getting Started

## 1. Installation

Automated installation scripts are provided to set up both frontend and backend.

### Windows

```bash
npm run install:windows
```

### linux / Linux

```bash
npm run install:linux
```

These scripts will:

1. Install root dependencies.
2. Install frontend dependencies.
3. Create a Python virtual environment (`backend/.venv`).
4. Install backend Python requirements.
5. Start the PostgreSQL container using Docker.

---

## ⚠ Environment Setup

Inside the backend folder there is an example environment file.

```
backend/.env.example
```

Create a new `.env` file based on it:

```bash
cp backend/.env.example backend/.env
```

Then add your API key:

```
GEMINI_API_KEY=your_key_here
```

---

# 🧪 Activate Backend Virtual Environment (Optional)

If you want to manually work inside the backend Python environment:

### linux

```bash
npm run activate:linux
```

### Windows

```bash
npm run activate:windows
```

---

# 🚀 Running the Application (Development)

Run both frontend and backend together.

### linux

```bash
npm run dev:linux
```

### Windows

```bash
npm run dev:windows
```

Services:

* **Frontend:** http://localhost:5173
* **Backend API:** http://localhost:8000

---

# 🌱 Database Seeding

Run the seed script to populate the database.

### linux

```bash
npm run seed:linux
```

### Windows

```bash
npm run seed:windows
```

---

# 📦 Production Build

Build the frontend:

```bash
npm run build
```

---

# ▶ Running Production Mode

### linux

```bash
npm run run:linux
```

### Windows

```bash
npm run run:windows
```

This will start:

* Backend FastAPI server
* Frontend preview server
