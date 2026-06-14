#!/bin/bash

# Terminate all background processes spawned by this script on exit
trap "kill 0" EXIT

echo "=========================================="
echo "⚡ Starting Smartin: Smart Lab Tech Assistant ⚡"
echo "=========================================="

# 1. Start backend FastAPI server
echo "📦 Spinning up FastAPI backend server (Port 8000)..."
cd backend
if [ ! -d "venv" ]; then
    echo "❌ Virtual environment 'venv' not found in backend directory."
    echo "Please run: cd backend && python3 -m venv venv && pip install -r requirements.txt"
    exit 1
fi
source venv/bin/activate
uvicorn app.main:app --reload --port 8000 &
cd ..

# Wait 2 seconds for backend to initialize database
sleep 2

# 2. Start frontend React dev server
echo "💻 Spinning up Vite React frontend server (Port 5173)..."
cd frontend
if [ ! -d "node_modules" ]; then
    echo "📦 Node modules not found. Installing..."
    npm install
fi
npm run dev &
cd ..

echo "=========================================="
echo "🚀 Servers are running! Access the UI here:"
echo "👉 http://localhost:5173"
echo "Press Ctrl+C to terminate both servers."
echo "=========================================="

# Keep script running to monitor logs
wait
