#!/usr/bin/env python3
"""
Mi Band Heart Rate Monitor - Backend Runner
Simple script to run the FastAPI backend server
"""

import uvicorn

if __name__ == "__main__":
    print("🚀 Starting Mi Band Heart Rate Monitor Backend")
    print("📡 API will be available at: http://localhost:8000")
    print("📖 API docs at: http://localhost:8000/docs")
    print("🔍 Starting Bluetooth scanning...")

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,
        log_level="info"
    )