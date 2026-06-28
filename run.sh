#!/bin/bash

echo "Starting Prism-RAG components..."

# Stop on any error during setup
set -e

# Setup and run python-bridge
echo "Starting Python Bridge on port 8000..."
cd python-bridge
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
source venv/bin/activate
pip install fastapi uvicorn pydantic
python main.py &
PYTHON_PID=$!
cd ..

# Setup and run rust-core
echo "Starting Rust Core..."
cd rust-core
cargo +stable run &
RUST_PID=$!
cd ..

# Setup and run react-ui
echo "Starting React UI..."
cd react-ui
npm install
npm run dev &
REACT_PID=$!
cd ..

echo "====================================="
echo "All services started successfully!"
echo "React UI: (Check terminal for Vite URL)"
echo "Python Bridge: http://127.0.0.1:8000"
echo "Rust Core: (Running in background)"
echo "Press Ctrl+C to stop all services."
echo "====================================="

# Trap Ctrl+C (SIGINT) and kill background processes
trap "echo 'Stopping services...'; kill $PYTHON_PID $RUST_PID $REACT_PID; exit" SIGINT SIGTERM

# Wait for background processes
wait $REACT_PID $PYTHON_PID $RUST_PID
