# Smart Attendance & Academic Analytics System

AI-powered Student Attendance Management System for university/college environments with real-time face recognition, academic dashboards, ML risk prediction, and parent notifications.

## Features

- **AI Face Recognition Attendance** — Real-time webcam detection, liveness verification, anti-spoofing, duplicate prevention
- **Student Smart Profile Dashboard** — Auto-opens on recognition with full academic profile
- **Current Semester Subjects** — Enrolled subjects with marks, attendance, assignments
- **Assignment Tracking** — Pending/submitted with overdue detection
- **Attendance Analytics** — Calendar, heatmaps, weekly trends, AI predictions
- **Semester History** — Complete academic history with downloadable transcript
- **AI Risk Prediction** — Academic risk, detention probability, placement readiness
- **AI Insights** — Smart recommendations and trend analysis
- **Parent Notifications** — SMS/Email/WhatsApp alerts for low attendance
- **Faculty Dashboard** — Class analytics, weak student monitoring, assignment management
- **Admin Dashboard** — RBAC, audit logs, data export, face dataset management
- **AI Chat Assistant** — Natural language academic queries

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Chart.js, Lucide Icons |
| Backend | FastAPI, SQLAlchemy, JWT Auth |
| Database | SQLite (default) / PostgreSQL |
| AI/ML | OpenCV, face_recognition, scikit-learn, NumPy |

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- (Optional) PostgreSQL for production

### Backend Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
python seed_data.py
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:5173

### Demo Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| Faculty | `faculty1` | `faculty123` |
| Student | `cs2021001` | `student123` |

## Docker (PostgreSQL)

```bash
docker-compose up -d
```

Set `DATABASE_URL=postgresql://attendance:attendance123@localhost:5432/smart_attendance` in `backend/.env`

## Project Structure

```
smart-attendance-system/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── models/              # SQLAlchemy models
│   │   ├── routers/             # API endpoints
│   │   ├── services/            # Face recognition, ML, chat, notifications
│   │   ├── schemas/             # Pydantic schemas
│   │   └── utils/               # Auth helpers
│   ├── seed_data.py             # Sample data seeder
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/               # Dashboard pages
│   │   ├── components/          # Reusable UI components
│   │   ├── context/             # Auth context
│   │   └── api/                 # Axios client
│   └── package.json
└── docker-compose.yml
```

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `POST /api/auth/login` | JWT authentication |
| `POST /api/attendance/mark` | Face recognition attendance |
| `GET /api/students/me/dashboard` | Student dashboard data |
| `GET /api/attendance/analytics/{id}` | Attendance analytics |
| `POST /api/chat/ask` | AI chat assistant |
| `GET /api/faculty/dashboard` | Faculty dashboard |
| `GET /api/admin/stats` | Admin statistics |
| `POST /api/face/register` | Register student face |

## Environment Variables

Create `backend/.env`:

```env
SECRET_KEY=your-secret-key
DATABASE_URL=sqlite:///./attendance.db
FACE_CONFIDENCE_THRESHOLD=0.65
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
OPENAI_API_KEY=sk-...  # Optional for enhanced chat
```

## Face Recognition Notes

- Place student face images in `backend/face_datasets/{student_id}/`
- Or register via `POST /api/face/register` with base64 image
- System falls back to mock mode if OpenCV/face_recognition unavailable
- Liveness detection requires blink + head movement confirmation

## License

MIT
