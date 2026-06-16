# Task Management Backend API

Express + TypeScript REST API with JWT authentication, MongoDB, Socket.io real-time updates, and Swagger documentation.

**TruBot AI — Full Stack Lead/Developer (MERN Stack) Assignment**

## Features

- User authentication (register, login, logout) with JWT + refresh tokens
- CRUD operations for tasks with user assignment
- Real-time task updates via Socket.io
- MongoDB with Mongoose schemas and indexes
- Input validation and centralized error handling
- Swagger API docs at `/api/docs`
- Rate limiting, Helmet, bcrypt password hashing

## Prerequisites

- Node.js 20+
- MongoDB 7+

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

Server: `http://localhost:5000`  
API docs: `http://localhost:5000/api/docs`

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 5000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Access token secret |
| `JWT_REFRESH_SECRET` | Refresh token secret |
| `CLIENT_URL` | Frontend URL for CORS |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh token |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/tasks` | List tasks (filterable) |
| POST | `/api/tasks` | Create task |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |
| GET | `/api/users` | List users |

## Scripts

```bash
npm run dev      # Development with hot reload
npm run build    # Compile TypeScript
npm start        # Run production build
npm test         # Run tests
```

## Docker

```bash
docker build -t task-management-backend .
docker run -p 5000:5000 --env-file .env task-management-backend
```

## Frontend

Pair with: [task-management-frontend](https://github.com/akbariraj63/task-management-frontend)

## Documentation

See `docs/` for technical Q&A answers and architecture decisions.
