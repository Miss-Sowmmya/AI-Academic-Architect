# AI Academic Architect

**"Describe the graduate you want to produce, and AI automatically designs the academic journey."**

A production-ready MERN Stack application powered by Google Gemini AI for intelligent academic curriculum design.

---

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React.js, Bootstrap 5, React Router, Chart.js, ReactFlow |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Auth | JWT, bcryptjs |
| AI | Google Gemini Pro |

---

## Quick Start

### Prerequisites
- Node.js >= 18
- MongoDB (local or Atlas)
- Google Gemini API key

### Installation

```bash
# Clone & install all dependencies
npm run install:all

# Configure environment
cp server/.env.example server/.env
# → Set MONGODB_URI and GEMINI_API_KEY in server/.env

# Seed sample data
cd server && node seed.js

# Start development (both server and client)
cd .. && npm run dev
```

### Environment Variables (`server/.env`)

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/ai_academic_architect
JWT_SECRET=your_jwt_secret_minimum_32_characters
JWT_EXPIRE=7d
GEMINI_API_KEY=your_google_gemini_api_key
CLIENT_URL=http://localhost:3000
BCRYPT_SALT_ROUNDS=12
```

---

## API

- Base URL: `http://localhost:5000/api`
- Health: `GET /api/health`
- Full reference: `server/API.md`

---

## Architecture

```
server/
├── config/          # DB, Gemini AI, JWT configuration
├── controllers/     # 17 controllers, 99 API endpoints
├── middleware/      # Auth, validation, rate limiting, error handling
├── models/          # 14 Mongoose models
├── routes/          # 17 route files
└── services/        # 12 service modules incl. AI engines
```

---

## Default Credentials (after seeding)

```
Email    : admin@aiarchitect.edu
Password : Admin@1234
```
