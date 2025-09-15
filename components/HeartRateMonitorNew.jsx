'use client';

import { useState, useEffect } from 'react';
import { Heart, Activity, Bluetooth, Signal, RefreshCw } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import apiService from '../lib/api-service';

export default function HeartRateMonitor() {
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [heartRateData, setHeartRateData] = useState([]);
  const [currentHeartRate, setCurrentHeartRate] = useState(0);
  const [stats, setStats] = useState({ min: 0, max: 0, avg: 0 });
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load devices on component mount
  useEffect(() => {
    loadDevices();

    // Set up event listeners
    apiService.on('connected', handleConnected);
    apiService.on('disconnected', handleDisconnected);
    apiService.on('heartRate', handleHeartRateData);
    apiService.on('error', handleError);

    // Start heart rate stream
    apiService.startHeartRateStream();

    // Cleanup on unmount
    return () => {
      apiService.off('connected', handleConnected);
      apiService.off('disconnected', handleDisconnected);
      apiService.off('heartRate', handleHeartRateData);
      apiService.off('error', handleError);
      apiService.disconnect();
    };
  }, []);

  // Periodically refresh devices list
  useEffect(() => {
    const interval = setInterval(loadDevices, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const loadDevices = async () => {
    try {
      setError(null);
      const devicesData = await apiService.getDevices();
      setDevices(devicesData);
    } catch (error) {
      console.error('Error loading devices:', error);
      setError('Failed to load devices');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnected = () => {
    console.log('Connected to backend');
    setIsConnected(true);
    setError(null);
  };

  const handleDisconnected = () => {
    console.log('Disconnected from backend');
    setIsConnected(false);
  };

  const handleHeartRateData = (data) => {
    if (!selectedDevice || data.device_id === selectedDevice) {
      setCurrentHeartRate(data.heart_rate);
      setStats(data.stats);

      const newDataPoint = {
        time: new Date(data.timestamp).toLocaleTimeString(),
        heartRate: data.heart_rate,
        timestamp: data.timestamp
      };

      setHeartRateData(prev => {
        const newData = [...prev, newDataPoint];
        return newData.slice(-20); // Keep last 20 points
      });
    }
  };

  const handleError = (errorData) => {
    setError(errorData.message || 'Connection error');
  };

  const handleDeviceSelect = async (deviceId) => {
    try {
      setError(null);
      await apiService.selectDevice(deviceId);

      setSelectedDevice(deviceId);
      setHeartRateData([]);
      setCurrentHeartRate(0);
      setStats({ min: 0, max: 0, avg: 0 });

      console.log(`Selected device: ${deviceId}`);
    } catch (error) {
      console.error('Error selecting device:', error);
      setError('Failed to select device');
    }
  };

  const handleRefreshDevices = async () => {
    setIsLoading(true);
    await loadDevices();

    // Also restart scanning on backend
    try {
      await apiService.restartScanning();
    } catch (error) {
      console.error('Error restarting scanning:', error);
    }
  };

  const getHeartRateStatus = (hr) => {
    if (hr < 60) return { status: 'low', color: 'text-blue-500' };
    if (hr < 100) return { status: 'normal', color: 'text-green-500' };
    if (hr < 150) return { status: 'elevated', color: 'text-yellow-500' };
    return { status: 'high', color: 'text-red-500' };
  };

  const hrStatus = getHeartRateStatus(currentHeartRate);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Mi Band Heart Rate Monitor
          </h1>
          <div className="flex items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-500" />
            <span className="text-sm text-gray-600">Loading devices...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          Mi Band Heart Rate Monitor
        </h1>
        <div className="flex items-center justify-center gap-2">
          <Bluetooth className={`w-5 h-5 ${isConnected ? 'text-green-500' : 'text-red-500'}`} />
          <span className={`text-sm ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>

        {error && (
          <div className="mt-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded">
            ⚠️ {error}
          </div>
        )}
      </div>

      {/* Device Selection */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Signal className="w-5 h-5" />
            Device Selection
          </h2>
          <button
            onClick={handleRefreshDevices}
            disabled={isLoading}
            className="flex items-center gap-2 px-3 py-2 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {devices.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-2">
              No Mi Band devices detected. Make sure your device is nearby and broadcasting heart rate data.
            </p>
            <p className="text-sm text-gray-400">
              📱 Start heart rate measurement on your Mi Band or begin a workout in the Mi Fit app.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {devices.map((device) => (
              <button
                key={device.id}
                onClick={() => handleDeviceSelect(device.id)}
                className={`p-4 rounded-lg border-2 transition-all text-left ${
                  selectedDevice === device.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div>
                  <h3 className="font-medium text-gray-800">{device.name}</h3>
                  <p className="text-sm text-gray-500">ID: {device.id.slice(0, 17)}...</p>
                  <p className="text-sm text-gray-500">RSSI: {device.rssi}dBm</p>
                  <p className="text-xs text-gray-400">
                    Detected: {new Date(device.first_seen).toLocaleTimeString()}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedDevice && (
        <>
          {/* Current Heart Rate */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Heart className="w-5 h-5 text-red-500" />
              Current Heart Rate
            </h2>

            <div className="text-center">
              <div className={`text-6xl font-bold ${hrStatus.color} mb-2`}>
                {currentHeartRate || '--'}
              </div>
              <div className="text-gray-500 mb-4">BPM</div>

              <div className="flex justify-center gap-8 text-sm">
                <div className="text-center">
                  <div className="text-gray-500">Min</div>
                  <div className="font-semibold">{stats.min || '--'}</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-500">Avg</div>
                  <div className="font-semibold">{stats.avg || '--'}</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-500">Max</div>
                  <div className="font-semibold">{stats.max || '--'}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Heart Rate Chart */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Heart Rate Trend
            </h2>

            {heartRateData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={heartRateData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 12 }}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      domain={['dataMin - 5', 'dataMax + 5']}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip
                      labelFormatter={(label) => `Time: ${label}`}
                      formatter={(value) => [`${value} BPM`, 'Heart Rate']}
                    />
                    <Line
                      type="monotone"
                      dataKey="heartRate"
                      stroke="#ef4444"
                      strokeWidth={2}
                      dot={{ fill: '#ef4444', strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                Waiting for heart rate data...
                <br />
                <span className="text-sm mt-2">
                  📱 Make sure your Mi Band is actively measuring heart rate
                </span>
              </div>
            )}
          </div>
        </>
      )}

      {/* Backend Status */}
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="text-xs text-gray-600 text-center">
          <p>Backend: Python FastAPI + Bleak | Frontend: Next.js + React</p>
          <p>Real-time data via Server-Sent Events</p>
        </div>
      </div>
    </div>
  );
}