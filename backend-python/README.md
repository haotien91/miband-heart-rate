# Python FastAPI Backend for Mi Band Heart Rate Monitor

This is a FastAPI-based backend that uses Bleak for Bluetooth LE scanning and provides RESTful API endpoints for Mi Band heart rate monitoring.

## Why Python Backend?

The Python backend was created to solve Bluetooth connectivity issues on embedded systems like NXP imx.93:

- **Bleak library** has better ARM/embedded support than Node.js Noble
- **Direct BlueZ integration** on Linux systems
- **Fewer native dependencies** and compilation issues
- **Proven compatibility** with Mi Band devices

## Requirements

- Python 3.8+
- Bluetooth adapter
- Linux with BlueZ (recommended) or macOS/Windows

## Installation

1. **Create virtual environment** (recommended):
```bash
python3 -m venv venv
source venv/bin/activate  # Linux/macOS
# or
venv\Scripts\activate     # Windows
```

2. **Install dependencies**:
```bash
pip install -r requirements.txt
```

## Running the Backend

### Method 1: Direct Python execution
```bash
python main.py
```

### Method 2: Using the runner script
```bash
python run.py
```

### Method 3: Using Uvicorn directly
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The backend will start on `http://localhost:8000`

## API Endpoints

### Device Management
- `GET /api/devices` - Get list of detected Mi Band devices
- `POST /api/devices/{device_id}/select` - Select device for monitoring
- `GET /api/devices/{device_id}/heartrate` - Get heart rate for specific device

### Heart Rate Data
- `GET /api/heartrate/current` - Get current heart rate (selected device)
- `GET /api/heartrate/history/{device_id}` - Get heart rate history
- `GET /api/heartrate/stream` - Server-Sent Events stream for real-time data

### Scanning Control
- `GET /api/scanning/status` - Get scanning status
- `POST /api/scanning/restart` - Restart Bluetooth scanning

### Documentation
- `GET /docs` - Interactive API documentation (Swagger UI)
- `GET /redoc` - Alternative API documentation

## Usage with Frontend

The Python backend provides the same functionality as the Node.js version but with better embedded system compatibility:

1. **Start the Python backend** on port 8000
2. **Start the Next.js frontend** on port 3000
3. The frontend will connect to the backend via REST API and Server-Sent Events

## Configuration

### Environment Variables
- `HOST` - Server host (default: 0.0.0.0)
- `PORT` - Server port (default: 8000)
- `LOG_LEVEL` - Logging level (default: info)

### CORS Settings
The backend is configured to allow requests from:
- `http://localhost:3000` (Next.js dev server)
- `http://localhost:3001` (Next.js alternative port)

## Troubleshooting

### Bluetooth Permissions (Linux)
```bash
# Add user to bluetooth group
sudo usermod -a -G bluetooth $USER

# Or run with sudo
sudo python main.py
```

### Device Detection Issues
1. Ensure Mi Band is actively measuring heart rate
2. Start workout or manual measurement in Mi Fit app
3. Check that device is not connected to phone app

### Port Conflicts
Change the port in `main.py` or use environment variable:
```bash
PORT=8001 python main.py
```

## Development

### Code Structure
```
backend-python/
├── main.py           # Main FastAPI application
├── run.py            # Simple runner script
├── requirements.txt  # Python dependencies
└── README.md         # This file
```

### Adding New Features
1. Add new endpoints in `main.py`
2. Update data models as needed
3. Test with interactive docs at `/docs`

### Testing
The backend includes automatic API documentation that can be used for testing:
1. Start the server
2. Open `http://localhost:8000/docs`
3. Use the interactive interface to test endpoints

## Production Deployment

### Using Gunicorn
```bash
pip install gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Using Docker
```dockerfile
FROM python:3.9-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .
EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## License

MIT License