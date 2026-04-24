# Sign Language Detection System

A full-stack AI web application for real-time sign language detection using YOLOv5.

## Project Structure

```
sign detector ai/
├── frontend/          # React + Vite frontend
├── backend/           # Node.js + Express API server
└── ml-service/        # Python Flask + YOLOv5 inference service
```

## Quick Start

### 1. Python ML Service

```bash
cd ml-service
pip install -r requirements.txt
python app.py
# Runs on http://localhost:8000
# Starts in MOCK mode if no best.pt weights found
```

### 2. Node.js Backend

```bash
cd backend
npm install
# Edit .env with your MongoDB URI
npm run dev
# Runs on http://localhost:5000
```

### 3. React Frontend

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173
```

## Environment Variables

### backend/.env
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/sign-detector
JWT_SECRET=your_secret_key
ML_SERVICE_URL=http://localhost:8000
```

### frontend/.env
```
VITE_API_URL=http://localhost:5000
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login user |
| POST | /api/detect/image | Detect sign from image |
| GET | /api/history | Get detection history |
| DELETE | /api/history/:id | Delete a prediction |

## ML Model

Place your trained YOLOv5 weights at `ml-service/weights/best.pt`.
Without weights, the service runs in **mock mode** returning random predictions.

## Tech Stack

- **Frontend:** React, Vite, React Router, Axios, Socket.io-client
- **Backend:** Node.js, Express, Mongoose, Multer, JWT, Socket.io
- **ML Service:** Python, Flask, YOLOv5, OpenCV, Pillow
- **Database:** MongoDB
