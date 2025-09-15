'use client';

import { useState, useEffect } from 'react';
import { Heart, Activity, Bluetooth, Signal } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function HeartRateMonitor() {
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [heartRateData, setHeartRateData] = useState([]);
  const [currentHeartRate, setCurrentHeartRate] = useState(0);
  const [stats, setStats] = useState({ min: 0, max: 0, avg: 0 });
  const [isConnected, setIsConnected] = useState(false);
  const [ws, setWs] = useState(null);

  useEffect(() => {
    const websocket = new WebSocket('ws://localhost:8080');
    
    websocket.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
    };
    
    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'devices':
          setDevices(data.devices);
          break;
          
        case 'newDevice':
          setDevices(prev => [...prev, data.device]);
          break;
          
        case 'heartRate':
          if (!selectedDevice || data.deviceId === selectedDevice) {
            setCurrentHeartRate(data.heartRate);
            setStats(data.stats);
            
            const newDataPoint = {
              time: new Date(data.timestamp).toLocaleTimeString(),
              heartRate: data.heartRate,
              timestamp: data.timestamp
            };
            
            setHeartRateData(prev => {
              const newData = [...prev, newDataPoint];
              return newData.slice(-20); // Keep last 20 points
            });
          }
          break;
      }
    };
    
    websocket.onclose = () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    };
    
    websocket.onerror = (error) => {
      console.error('WebSocket error:', error);
      setIsConnected(false);
    };
    
    setWs(websocket);
    
    return () => {
      websocket.close();
    };
  }, [selectedDevice]);

  const handleDeviceSelect = (deviceId) => {
    setSelectedDevice(deviceId);
    setHeartRateData([]);
    setCurrentHeartRate(0);
    setStats({ min: 0, max: 0, avg: 0 });
    
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'subscribe',
        deviceId: deviceId
      }));
    }
  };

  const getHeartRateStatus = (hr) => {
    if (hr < 60) return { status: 'low', color: 'text-blue-500' };
    if (hr < 100) return { status: 'normal', color: 'text-green-500' };
    if (hr < 150) return { status: 'elevated', color: 'text-yellow-500' };
    return { status: 'high', color: 'text-red-500' };
  };

  const hrStatus = getHeartRateStatus(currentHeartRate);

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
      </div>

      {/* Device Selection */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Signal className="w-5 h-5" />
          Device Selection
        </h2>
        
        {devices.length === 0 ? (
          <p className="text-gray-500 text-center py-4">
            No Mi Band devices detected. Make sure your device is nearby and broadcasting heart rate data.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {devices.map((device) => (
              <button
                key={device.id}
                onClick={() => handleDeviceSelect(device.id)}
                className={`p-4 rounded-lg border-2 transition-all ${
                  selectedDevice === device.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="text-left">
                  <h3 className="font-medium text-gray-800">{device.name}</h3>
                  <p className="text-sm text-gray-500">ID: {device.id.slice(0, 8)}...</p>
                  <p className="text-xs text-gray-400">
                    Detected: {new Date(device.firstSeen).toLocaleTimeString()}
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
                {currentHeartRate}
              </div>
              <div className="text-gray-500 mb-4">BPM</div>
              
              <div className="flex justify-center gap-8 text-sm">
                <div className="text-center">
                  <div className="text-gray-500">Min</div>
                  <div className="font-semibold">{stats.min}</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-500">Avg</div>
                  <div className="font-semibold">{stats.avg}</div>
                </div>
                <div className="text-center">
                  <div className="text-gray-500">Max</div>
                  <div className="font-semibold">{stats.max}</div>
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
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}