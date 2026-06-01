# RoboForge

RoboForge is a full-stack robotics LMS for project-based courses, free previews, paid course unlocks, progress tracking, quizzes, assignments, downloadable resources, certificates, coupons, notifications, waitlist capture, and admin course management.

Core promise: **Build Real Robots From Scratch.**

## Features

- Premium dark UI for a robotics academy
- Next.js App Router frontend with TypeScript, Tailwind CSS, Framer Motion, Lucide icons, and Recharts
- FastAPI backend with SQLModel, Pydantic validation, JWT auth, bcrypt password hashing, role-based access control, and Alembic structure
- PostgreSQL-ready persistence with SQLite test support
- Free preview and premium lesson/resource access rules
- Razorpay Standard Checkout flow with server-side order creation and signature verification
- Learner dashboard with course progress, certificates, notifications, and recommendations
- Interactive Robotics Labs with browser-native SVG/canvas/math simulators, progress persistence, locked-lab conversion, and admin metadata management
- Quizzes, assignment submissions, coupon validation, enrollments, and verifiable certificates
- Admin dashboard and editor APIs/UI for courses, labs, modules, lessons, resources, users, purchases, coupons, quizzes, assignments, certificates, waitlist, and publishing
- Local storage abstraction for downloadable course files
- Docker Compose for frontend, backend, and PostgreSQL
- Seed course: `Build a 2-DOF Robot Arm from Scratch`

## Tech Stack

Frontend:
- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- shadcn-style local UI components
- Framer Motion
- Lucide React
- Recharts

Backend:
- FastAPI
- SQLModel / SQLAlchemy
- PostgreSQL
- Pydantic Settings
- JWT via python-jose
- Passlib bcrypt
- Alembic
- Pytest
- ReportLab for certificate PDF generation

Payments:
- Razorpay Standard Checkout
- Backend-only secret usage
- Server-side signature verification before purchase unlock

Certificates:
- Backend eligibility checks
- PDF certificate generation
- Public verification route
- Admin revocation support

## Folder Structure

```text
RoboForge/
  backend/
    app/
      core/
      models/
      routers/
      schemas/
      scripts/
      services/
      main.py
    tests/
    alembic/
    Dockerfile
    requirements.txt
  frontend/
    app/
    components/
      labs/
    lib/
    types/
    Dockerfile
    package.json
  docker-compose.yml
  README.md
```

## Environment Setup

Backend:

```bash
cp backend/.env.example backend/.env
```

Frontend:

```bash
cp frontend/.env.example frontend/.env.local
```

For production, use strong secrets and real Razorpay keys. Never expose `RAZORPAY_KEY_SECRET` to the frontend.

For non-Docker local backend runs, either run a local PostgreSQL database and update `DATABASE_URL`, or use SQLite for development:

```env
DATABASE_URL=sqlite:///./roboforge.db
```

## Run Locally Without Docker

From the project root, this starts both local dev services and seeds the default data:

```bash
npm run dev
```

The root dev command starts FastAPI on `http://127.0.0.1:8000` when it is not already running, then starts Next.js on `http://localhost:3000`.

Backend:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
# Make sure backend/.env uses either a reachable PostgreSQL URL or sqlite:///./roboforge.db
alembic upgrade head
python -m app.scripts.seed
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Open:
- Frontend: http://localhost:3000
- API docs: http://localhost:8000/docs

## Run With Docker

```bash
docker compose up --build
```

Services:
- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- PostgreSQL: localhost:5432

Seed the Docker database:

```bash
docker compose exec backend alembic upgrade head
docker compose exec backend python -m app.scripts.seed
```

## Database Migration

Alembic migrations live in `backend/alembic/versions`.

```bash
cd backend
alembic upgrade head
```

The backend still calls `create_all` at startup for local convenience, but production deployments should run migrations explicitly before starting the API.

## Test Accounts

Admin:
- Email: `admin@roboforge.in`
- Password: `Admin@12345`

Learner:
- Email: `learner@roboforge.in`
- Password: `Learner@12345`

## Razorpay Test Setup

Set these in `backend/.env`:

```env
RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=xxxxx
RAZORPAY_WEBHOOK_SECRET=xxxxx
STORAGE_BACKEND=local
LOCAL_STORAGE_ROOT=storage
EMAIL_MODE=log
```

Set this in `frontend/.env.local`:

```env
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxx
```

Payment flow:
1. Frontend calls `POST /payments/create-order` with `course_id` and optional `coupon_code`.
2. Backend creates a Razorpay order using the secret key.
3. Frontend opens Razorpay Checkout using only the public key.
4. Frontend sends payment id, order id, and signature to `POST /payments/verify`.
5. Backend verifies the signature before marking a `SUCCESS` purchase.
6. Backend creates or updates enrollment and sends an in-app notification.

## Course Platform Flow

1. Learner registers or logs in.
2. Learner browses `/courses`, filters/searches, and opens `/courses/{slug}`.
3. Free previews are available immediately.
4. Premium lessons/resources are enforced by backend access checks.
5. Purchase verification creates course access and enrollment.
6. Learner completes lessons, quizzes, and assignments.
7. Learner opens related browser labs from `/labs`, course detail pages, lesson callouts, or dashboard.
8. Dashboard shows course progress, lab progress, next lesson, notifications, and certificates.

## Interactive Robotics Labs

RoboForge includes Level 1 Interactive Labs so learners can experiment with robotics concepts directly in the browser instead of only watching lessons.

Routes:
- Labs index: `/labs`
- Lab detail: `/labs/{slug}`
- Learner lab dashboard: `/dashboard/labs`
- Admin lab management: `/admin/labs`

Seeded Level 1 labs:
- `inverse-kinematics-playground`: 2-DOF Inverse Kinematics Playground, free, beginner, 20 minutes
- `pid-controller-tuning`: PID Controller Tuning Lab, free, beginner, 25 minutes
- `trajectory-tracking`: Trajectory Tracking Lab, course-locked to `Build a 2-DOF Robot Arm from Scratch`, intermediate, 30 minutes
- `differential-drive-robot`: Differential Drive Robot Lab, free, beginner, 25 minutes

Access model:
- `FREE`: anyone can open and interact with the lab.
- `COURSE_LOCKED`: visible in the catalog, but simulator access requires the linked course purchase or admin role.
- `PREMIUM`: backend-ready access level for future paid lab packs or course bundles.

Progress model:
- `LabProgress` stores status, percentage, last simulator state JSON, completion time, and update time.
- `LabAttempt` stores input state, result state, optional score, and timestamp.
- `LabChallenge` stores lab-specific challenge metadata and success criteria.
- `LabChallengeProgress` stores completed challenge checks per learner.

How to seed labs:

```bash
cd backend
alembic upgrade head
python -m app.scripts.seed
```

The seed script is idempotent and updates the four default labs/challenges if they already exist.

Course integration:
- The 2-DOF robot arm course shows related labs on the course detail page.
- Lesson pages include "Try this concept in the browser lab" callouts for IK, PID/control, trajectory, and robot motion topics.
- The dashboard includes an Interactive Labs section with continue/suggested lab cards.

How to add a new lab:
1. Add or seed `Lab` metadata and `LabChallenge` rows.
2. Build the simulator under `frontend/components/labs/simulators`.
3. Add the simulator dynamic import and slug mapping in `frontend/app/labs/[slug]/page.tsx`.
4. Use shared lab controls/panels from `frontend/components/labs`.
5. Persist state through `api.saveLabProgress`, `api.createLabAttempt`, and `api.completeLab`.

Performance notes:
- Simulators use SVG or Canvas with lightweight math only.
- Continuous labs use `requestAnimationFrame` and clean up loops on unmount.
- Heavy simulator components are lazy-loaded with Next.js dynamic imports.
- HUD state is throttled or compact where practical; animation state lives in refs for canvas-heavy labs.
- No ROS, Gazebo, Isaac Sim, cloud simulation, or physics engine is required for Level 1 labs.

## Certificate Flow

Certificates are generated only when course access exists, required lessons are complete, required quizzes are passed, required assignments are approved, and the course is certificate-enabled.

Learners call `POST /certificates/generate/{course_id}`. Public verification is available at `/verify-certificate/{certificate_uid}`.

## API Endpoint Summary

Auth:
- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`

Users:
- `GET /users/me`
- `PATCH /users/me`

Courses:
- `GET /courses`
- `GET /courses/{slug}`
- `GET /courses/{slug}/modules`
- `GET /courses/{slug}/curriculum`
- `GET /courses/{slug}/lessons/{lesson_slug}`
- `POST /courses/{course_id}/enroll-free`
- `GET /enrollments/me`

Labs:
- `GET /labs`
- `GET /labs/{slug}`
- `GET /labs/{slug}/progress`
- `POST /labs/{slug}/progress`
- `POST /labs/{slug}/attempts`
- `POST /labs/{slug}/complete`
- `GET /labs/me/progress`

Progress:
- `GET /progress`
- `GET /progress/me`
- `POST /progress/lessons/{lesson_id}/complete`
- `POST /progress/lessons/{lesson_id}/time`
- `GET /progress/courses/{course_id}`

Payments:
- `POST /payments/create-order`
- `POST /payments/verify`
- `POST /payments/webhook`
- `GET /payments/my-purchases`

Coupons:
- `POST /coupons/validate`

Quizzes:
- `GET /courses/{course_id}/quizzes`
- `GET /quizzes/{quiz_id}`
- `POST /quizzes/{quiz_id}/submit`
- `GET /quizzes/{quiz_id}/attempts/me`

Assignments:
- `GET /courses/{course_id}/assignments`
- `GET /assignments/{assignment_id}`
- `POST /assignments/{assignment_id}/submit`
- `GET /assignments/my-submissions`

Certificates:
- `POST /certificates/generate/{course_id}`
- `GET /certificates/me`
- `GET /certificates/eligibility/{course_id}`
- `GET /certificates/{certificate_uid}`
- `GET /certificates/{certificate_uid}/download`
- `GET /certificates/verify/{certificate_uid}`

Notifications:
- `GET /notifications`
- `POST /notifications/{id}/read`

Waitlist:
- `POST /waitlist`

Admin:
- `GET /admin/stats`
- `POST /admin/courses`
- `PATCH /admin/courses/{course_id}`
- `DELETE /admin/courses/{course_id}`
- `POST /admin/courses/{course_id}/modules`
- `PATCH /admin/modules/{module_id}`
- `DELETE /admin/modules/{module_id}`
- `POST /admin/modules/{module_id}/lessons`
- `PATCH /admin/lessons/{lesson_id}`
- `DELETE /admin/lessons/{lesson_id}`
- `GET /admin/users`
- `PATCH /admin/users/{user_id}`
- `GET /admin/purchases`
- `GET /admin/coupons`
- `POST /admin/coupons`
- `PATCH /admin/coupons/{coupon_id}`
- `GET /admin/quizzes`
- `POST /admin/quizzes`
- `GET /admin/assignments`
- `POST /admin/assignments`
- `GET /admin/assignment-submissions`
- `PATCH /admin/assignment-submissions/{submission_id}`
- `GET /admin/labs`
- `POST /admin/labs`
- `PATCH /admin/labs/{lab_id}`
- `DELETE /admin/labs/{lab_id}`
- `POST /admin/labs/{lab_id}/challenges`
- `PATCH /admin/lab-challenges/{challenge_id}`
- `DELETE /admin/lab-challenges/{challenge_id}`
- `GET /admin/certificates`
- `PATCH /admin/certificates/{certificate_id}/revoke`
- `GET /admin/waitlist`

## Deployment Notes

- Use PostgreSQL in production.
- Set `JWT_SECRET` to a long random value.
- Restrict `BACKEND_CORS_ORIGINS` to production frontend origins.
- Store uploads in object storage by replacing `StorageService` implementation.
- Serve backend through HTTPS behind a reverse proxy or platform load balancer.
- Configure Razorpay webhooks and verify webhook signatures before trusting provider events.
- Add real SMTP credentials only after replacing development email logging.

## Admin Panel Usage

Admin routes include `/admin`, `/admin/courses`, `/admin/labs`, `/admin/users`, `/admin/purchases`, `/admin/coupons`, `/admin/certificates`, `/admin/quizzes`, `/admin/assignments`, and `/admin/resources`.

## Known Limitations

- File upload UI is future-ready; text/link assignment submissions are fully persisted now.
- Certificate PDFs use ReportLab when installed and fall back to a minimal PDF writer in lean dev environments.
- Admin pages expose management data and several create/review APIs; deeper rich editors can be expanded from the existing course editor.
- Lab simulators are Level 1 browser labs: 2D, physics-lite, no ROS/Gazebo/Isaac runtime, and no hardware-in-the-loop yet.
- Lab completion is persisted independently from certificate eligibility; required lab IDs can be added later without blocking current certificates.

## Future Roadmap

- AI Tutor integration for robotics doubt solving
- 3D robotics labs
- ROS 2 browser labs
- Gazebo cloud labs
- Isaac Sim cloud labs
- Hardware-in-the-loop labs
- Real video hosting provider integration
- Rich file-upload workflow for assignments
- Full quiz/question visual editor
- Coupon usage analytics
- S3/Cloudinary/Supabase storage adapter
- Email notifications
- Advanced analytics for course completion and revenue
