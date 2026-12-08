\# 🚀 WorkSphere - Multi-Tenant Project Management \& Workflow Automation



WorkSphere is a production-ready, multi-tenant SaaS platform where multiple organizations can manage their projects, tasks, teams, and automate workflows.



\## 🛠️ Tech Stack

\- \*\*Frontend:\*\* Next.js 16 (App Router), React, Tailwind CSS

\- \*\*Backend API:\*\* Node.js, Express, TypeScript

\- \*\*Database:\*\* PostgreSQL 15

\- \*\*Cache/Queue:\*\* Redis 7

\- \*\*Analytics Service:\*\* Python 3.11, FastAPI

\- \*\*AI Integration:\*\* Groq API (LLaMA-3.1)

\- \*\*Containerization:\*\* Docker \& Docker Compose

\- \*\*Testing:\*\* Jest, Supertest



\## ✨ Key Features

\- \*\*Multi-Tenancy:\*\* Complete data isolation between organizations.

\- \*\*Auth \& RBAC:\*\* JWT-based Authentication with Role-Based Access Control.

\- \*\*Project \& Task Management:\*\* Kanban Board, Task Assignments, and Milestones.

\- \*\*AI Assistant:\*\* Context-aware AI chatbot for project insights (using Groq).

\- \*\*Python Analytics:\*\* Microservice to calculate project health and completion rates.

\- \*\*Conflict Detection:\*\* Optimistic locking (Versioning) to prevent silent task overwrites.

\- \*\*Dockerized:\*\* One command deployment for the entire stack.



\## 🚀 Running Locally (Docker)

1\. Clone the repo: `git clone https://github.com/458458atul/workspheres.git`

2\. Add your Groq API key in `.env` file at root:

