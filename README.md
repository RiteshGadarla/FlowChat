# FlowChat

FlowChat is a complete chat application built with a modern tech stack, featuring an AI-integrated backend and a responsive frontend.

---

## 🏗 Project Structure

- **`/` (Root):** Scripts for managing and running both frontend and backend concurrently.
- **`frontend/`:** React application built with Vite.
- **`backend/`:** FastAPI server with PostgreSQL (via Docker) and Python-based AI integrations.

---

## 🛠 Prerequisites

Before starting, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v16+)
- [Python 3.10+](https://www.python.org/downloads/)
- [Docker & Docker Compose](https://www.docker.com/products/docker-desktop)
- [Git](https://git-scm.com/)

---

## 🚀 Getting Started

### 1. Installation

We have provided automated scripts in the root `package.json` to handle dependency installation for both Windows and Linux (Ubuntu).

#### **Windows (CMD/PowerShell)**
```bash
npm run install:windows
```

#### **Ubuntu / Linux (Bash)**
```bash
npm run install:ubuntu
```

These scripts will:
1. Install root dependencies.
2. Install frontend `node_modules`.
3. Create a Python Virtual Environment (`.venv`) in `backend/` and install `requirements.txt`.
4. Start the PostgreSQL database container.

> [!IMPORTANT]
> A [backend/.env.example](file:///home/ritesh/Desktop/flowChat/backend/.env.example) has been provided. Before running the backend, you must rename it to `.env` or create your own `.env` file in the `backend/` directory with your `GEMINI_API_KEY`.

---

## 🚀 Running the Application

You can run both the frontend and backend simultaneously using the following commands:

#### **Windows**
```bash
npm run dev
```

#### **Ubuntu**
```bash
npm run dev2
```

- **Frontend:** [http://localhost:5173](http://localhost:5173)
- **Backend API:** [http://localhost:8000](http://localhost:8000)

---

## 💾 Database Seeding

Seeding is now **not included** in the main installation script to let you choose what to seed.

#### **Seed Everything (User + Amazon Data)**
- **Windows:** `npm run seed:all:windows`
- **Ubuntu:** `npm run seed:all:ubuntu`

#### **Seed Only Test User**
- **Windows:** `npm run seed:user:windows`
- **Ubuntu:** `npm run seed:user:ubuntu`

#### **Seed Only Amazon Data**
- **Windows:** `npm run seed:amazon:windows`
- **Ubuntu:** `npm run seed:amazon:ubuntu`

---

## 📄 License
MIT License. Feel free to use and modify.
