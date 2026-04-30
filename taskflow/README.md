# TaskFlow — Team Task Manager

A full-stack task management app with role-based access control, built with React + Node.js/Express + SQLite.

## 🚀 Live Demo

> **[Add your Railway URL here after deployment]**

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, Axios |
| Backend | Node.js, Express |
| Database | SQLite (via better-sqlite3) |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Validation | express-validator |
| Deployment | Railway |

---

## ✨ Features

- **Authentication** — Signup/Login with JWT tokens, persistent sessions
- **Role-Based Access Control** — Global roles (Admin/Member) + per-project roles
- **Projects** — Create, manage, delete projects; invite/remove members
- **Tasks** — Create, assign, update status, set priority & due dates
- **Kanban Board** — Visual board with To Do / In Progress / Done columns
- **Dashboard** — Stats overview, recent activity, overdue task alerts
- **Validations** — Full server-side validation on all endpoints

---

## 🏃 Running Locally

### Prerequisites
- Node.js 18+
- npm

### Setup

```bash
git clone <your-repo-url>
cd taskflow

# Install dependencies
npm install --prefix backend
npm install --prefix frontend
```

### Start Development Servers

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev       # runs on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm start         # runs on http://localhost:3000
```

The React app proxies API calls to localhost:5000 automatically.

---

## 🌐 Deploy to Railway

1. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-github-repo>
   git push -u origin main
   ```

2. **Create Railway project:**
   - Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
   - Select your repo

3. **Set environment variables in Railway dashboard:**
   ```
   JWT_SECRET=your-super-secret-key-here-change-this
   NODE_ENV=production
   DB_PATH=/data/taskflow.db
   ```

4. **Add a Volume (for SQLite persistence):**
   - In your Railway service → Volumes → Add Volume
   - Mount path: `/data`

5. Railway auto-detects `railway.toml` and deploys. Your app will be live!

---

## 🔑 API Reference

### Auth
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/signup` | Register user | No |
| POST | `/api/auth/login` | Login | No |
| GET | `/api/auth/me` | Get current user | Yes |
| GET | `/api/auth/users` | List all users | Yes |

### Projects
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/projects` | List user's projects | Yes |
| POST | `/api/projects` | Create project | Yes |
| GET | `/api/projects/:id` | Get project + members | Yes |
| PUT | `/api/projects/:id` | Update project | Admin/Owner |
| DELETE | `/api/projects/:id` | Delete project | Admin/Owner |
| POST | `/api/projects/:id/members` | Add member | Project Admin |
| DELETE | `/api/projects/:id/members/:userId` | Remove member | Project Admin |

### Tasks
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| GET | `/api/tasks` | All accessible tasks | Yes |
| GET | `/api/tasks/dashboard` | Stats + recent + overdue | Yes |
| GET | `/api/tasks/project/:id` | Tasks for a project | Yes |
| POST | `/api/tasks` | Create task | Yes |
| PUT | `/api/tasks/:id` | Update task | Member |
| DELETE | `/api/tasks/:id` | Delete task | Creator/Admin |

---

## 🔐 Role-Based Access Control

### Global Roles
- **Admin** — Full access to all projects and tasks
- **Member** — Access only to projects they've been added to

### Project Roles
- **Admin** — Can manage members, update/delete project, manage all tasks
- **Member** — Can create tasks, update task status, view project

---

## 📁 Project Structure

```
taskflow/
├── backend/
│   ├── db/
│   │   └── database.js      # SQLite setup & schema
│   ├── middleware/
│   │   └── auth.js          # JWT auth, role middleware
│   ├── routes/
│   │   ├── auth.js          # Auth endpoints
│   │   ├── projects.js      # Project CRUD + members
│   │   └── tasks.js         # Task CRUD + dashboard
│   ├── server.js            # Express entry point
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.js    # Sidebar navigation
│   │   │   └── TaskModal.js # Task create/edit modal
│   │   ├── context/
│   │   │   └── AuthContext.js
│   │   ├── pages/
│   │   │   ├── Dashboard.js
│   │   │   ├── Login.js
│   │   │   ├── Signup.js
│   │   │   ├── Projects.js
│   │   │   ├── ProjectDetail.js
│   │   │   └── Tasks.js
│   │   ├── App.js
│   │   └── App.css
│   └── package.json
├── railway.toml
└── README.md
```
