# FitAI Backend

A comprehensive MongoDB/Express backend for the FitAI fitness tracking application.

## Features

- **User Authentication** - JWT-based auth with refresh tokens
- **Profile Management** - BMR/TDEE calculations, goal tracking
- **Nutrition Logging** - Meal tracking, macro calculations, water intake
- **Workout Tracking** - Exercise logging, workout plans, stats
- **Cheat Meal Management** - Tracking with recovery calculations
- **Achievement System** - Gamification with rewards

## Setup

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

### Installation

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and secrets
npm run dev
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `MONGODB_URI` | MongoDB connection string | mongodb://localhost:27017/fitai |
| `JWT_SECRET` | JWT signing secret (min 32 chars) | - |
| `JWT_REFRESH_SECRET` | Refresh token secret (min 32 chars) | - |
| `FRONTEND_URL` | Allowed browser origins, comma-separated (Capacitor app origins are always allowed) | https://localhost:5173,http://localhost:5173 |
| `RATE_LIMIT_MAX_REQUESTS` | Requests per IP per window on `/api` | 100 |
| `RATE_LIMIT_AUTH_MAX` | Failed login/register/reset attempts per IP per window | 10 |

## API Endpoints

### Authentication `/api/auth`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/register` | Register new user |
| POST | `/login` | Login user |
| POST | `/refresh` | Refresh access token |
| POST | `/logout` | Logout user |
| GET | `/me` | Get current user |
| POST | `/change-password` | Change password |
| POST | `/forgot-password` | Request password reset |
| POST | `/reset-password` | Reset password with token |

### Profile `/api/profile`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Get user profile with calculations |
| PUT | `/` | Update profile |
| GET | `/targets` | Get daily nutrient targets |
| GET | `/goal-plan` | Get goal timeline and plan |
| GET | `/bmi` | Calculate BMI and ideal weight |

### Nutrition `/api/nutrition`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/log` | Log a meal |
| GET | `/daily` | Get daily summary |
| GET | `/weekly` | Get weekly summary |
| GET | `/insights` | Get nutrition insights |
| POST | `/water` | Log water intake |
| GET | `/suggestions` | Get meal suggestions |
| PUT | `/:logId` | Update meal log |
| DELETE | `/:logId` | Delete meal log |

### Workouts `/api/workout`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/log` | Log a workout |
| GET | `/history` | Get workout history |
| GET | `/today` | Get today's workout |
| GET | `/stats` | Get workout statistics |
| POST | `/generate-plan` | Generate workout plan |
| GET | `/plan` | Get current workout plan |
| PUT | `/exercise/:id` | Update exercise log |
| POST | `/:id/complete` | Complete workout |
| GET | `/exercises` | Get exercise library |

### Cheat Meals `/api/cheat-meal`

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/log` | Log cheat meal |
| GET | `/history` | Get cheat meal history |
| GET | `/analysis` | Get cheat meal analysis |
| GET | `/recovery` | Get recovery plan |
| GET | `/allowed` | Check if cheat meal allowed today |
| DELETE | `/:id` | Delete cheat meal |

## Calculations

### BMR (Basal Metabolic Rate)
Using Mifflin-St Jeor equation:
- Male: (10 × weightKg) + (6.25 × heightCm) - (5 × age) + 5
- Female: (10 × weightKg) + (6.25 × heightCm) - (5 × age) - 161

### TDEE (Total Daily Energy Expenditure)
BMR × Activity Multiplier:
- Sedentary: 1.2
- Lightly Active: 1.375
- Moderately Active: 1.55
- Very Active: 1.725
- Extremely Active: 1.9

### Macro Targets

Based on goal type:
- **Weight Loss**: 35% protein, 30% carbs, 35% fat
- **Muscle Gain**: 30% protein, 45% carbs, 25% fat
- **Recomposition**: 40% protein, 30% carbs, 30% fat
- **Endurance**: 25% protein, 55% carbs, 20% fat

## Development

```bash
npm run dev     # Development with watch mode
npm start       # Production
npm test        # Run tests
```

## Project Structure

```
backend/
├── src/
│   ├── config/         # Configuration files
│   ├── middleware/     # Express middleware
│   ├── models/         # Mongoose models
│   ├── routes/         # API routes
│   ├── services/       # Business logic
│   └── index.js        # Entry point
├── .env.example
├── package.json
└── README.md
```

## License

MIT