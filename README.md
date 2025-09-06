# Nakkenda Backend API

Modern REST API backend for the Nakkenda application, with real-time capabilities using Socket.IO.

## Project Structure

```
new-backend/
├── routes/
│   ├── auth.js         # Authentication routes
│   ├── posts.js        # Post management routes
│   ├── users.js        # User management routes
│   ├── stats.js        # Statistics routes
│   ├── messages.js     # Messaging routes
│   ├── referrals.js    # Referral system routes
│   ├── email.js        # Email verification routes
│   └── create/
│       └── ImageUpload.js  # Image upload handling
├── Schemas/            # MongoDB models
├── controllers/        # Business logic
├── uploads/           # Uploaded files
└── index.js           # Main application file
```

## API Endpoints

### Authentication
- `POST /api/auth/verify` - Verify user email with code
- `POST /api/auth/generate-invite-id` - Generate invite ID for user

### Posts
- `POST /api/posts/get-posts` - Get posts with filters
  - Supports user posts, platform filtering
  - Handles submission filtering

### Users
- `POST /api/users/identify` - User identification and status
- `POST /api/users/update-status` - Update user connection status
- `POST /api/users/notifications` - Create notification
- `GET /api/users/notifications/:userId` - Get user notifications

### Messages
- `GET /api/messages/conversations/:userId` - Get user conversations
- `GET /api/messages/conversation/:conversationId` - Get conversation messages
- `POST /api/messages/send` - Send a message
- `POST /api/messages/conversation` - Create or get conversation

### Stats
- `GET /api/stats/users` - Get user statistics

### Referrals
- `GET /api/referrals/network` - Get user's referral network
- `GET /api/referrals/stats` - Get referral statistics

### Email
- `POST /api/email/send-otp` - Send verification code
- `POST /api/email/verify-otp` - Verify OTP code

### File Upload
- `POST /api/upload/local/image` - Upload image files

## Real-time Features

Socket.IO is used for real-time updates:
- User presence/status (join/leave rooms)
- Notifications (instant delivery)
- Messages (real-time chat)
- Post updates (live changes)
- Connected users list

## Environment Variables

Required environment variables:
- `PORT` - Server port (default: 4000)
- `MONGODB_URI` - MongoDB connection string
- `NODE_ENV` - Environment (development/production)
- `EMAIL_SERVICE` - Email service provider (e.g., 'gmail')
- `EMAIL_USER` - Email account username
- `EMAIL_PASSWORD` - Email account password/app-specific password

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up environment variables:
   ```bash
   cp .env.example .env
   ```

3. Start the server:
   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

## API Documentation

API documentation is available at `http://localhost:4000/api-docs` when running the server.
