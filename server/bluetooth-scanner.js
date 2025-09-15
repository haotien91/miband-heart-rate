import noble from '@abandonware/noble';
import { WebSocketServer, WebSocket } from 'ws';

// 小米公司 ID
const XIAOMI_COMPANY_ID = '5701'; // 0x0157 的十六進位表示

// WebSocket 服務器
const wss = new WebSocketServer({ port: 8080 });
const clients = new Set();

// 連接的設備資訊
const devices = new Map();
const deviceHeartRates = new Map();

wss.on('connection', (ws) => {
  console.log('Client connected');
  clients.add(ws);
  
  // 發送目前已知的設備列表
  ws.send(JSON.stringify({
    type: 'devices',
    devices: Array.from(devices.values())
  }));
  
  ws.on('close', () => {
    clients.delete(ws);
    console.log('Client disconnected');
  });
  
  ws.on('message', (message) => {
    const data = JSON.parse(message);
    
    if (data.type === 'subscribe') {
      // 訂閱特定設備的心率數據
      ws.subscribedDevice = data.deviceId;
    }
  });
});

// 廣播訊息給所有客戶端
function broadcast(data) {
  const message = JSON.stringify(data);
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      // 如果客戶端訂閱了特定設備，只發送該設備的數據
      if (data.type === 'heartRate' && client.subscribedDevice) {
        if (data.deviceId === client.subscribedDevice) {
          client.send(message);
        }
      } else {
        client.send(message);
      }
    }
  });
}

// Noble 藍牙掃描
noble.on('stateChange', (state) => {
  console.log('Bluetooth state:', state);
  if (state === 'poweredOn') {
    console.log('Starting BLE scan...');
    // 更積極的掃描參數，類似 Python Bleak
    noble.startScanning([], true, (error) => {
      if (error) {
        console.error('Start scanning error:', error);
      } else {
        console.log('✓ Scanning started successfully');
      }
    }); 
  } else {
    noble.stopScanning();
  }
});

noble.on('discover', (peripheral) => {
  const advertisement = peripheral.advertisement;
  const localName = advertisement.localName;
  const deviceId = peripheral.uuid;
  const rssi = peripheral.rssi;
  
  // 記錄所有發現的設備
  if (localName) {
    console.log(`📱 Device: ${localName} (${deviceId.slice(0,8)}...) RSSI: ${rssi}dBm`);
  }
  
  // 特別關注目標 Mi Band (從 Python 結果得知)
  const targetUuid = 'A19C9218-D344-6478-D17A-B8A343DC1E3A';
  if (deviceId.toUpperCase() === targetUuid || 
      (localName && localName.includes('Xiaomi Smart Band'))) {
    console.log(`🎯 TARGET FOUND: ${localName || 'No Name'} (${deviceId})`);
  }
  
  // 更寬鬆的 Mi Band 檢測：按名稱優先
  const isMiBand = localName && (
    localName.includes('Xiaomi Smart Band') ||
    localName.includes('Mi Smart Band') ||
    localName.includes('Band') ||
    localName.includes('Mi Band')
  );
  
  if (isMiBand) {
    console.log(`✅ MI BAND DETECTED: ${localName}`);
    
    // 直接添加設備，不依賴製造商數據
    if (!devices.has(deviceId)) {
      const deviceInfo = {
        id: deviceId,
        name: localName,
        address: peripheral.address || deviceId,
        firstSeen: new Date().toISOString()
      };
      devices.set(deviceId, deviceInfo);
      
      broadcast({
        type: 'newDevice',
        device: deviceInfo
      });
      
      console.log(`📤 Device added: ${localName}`);
    }
    
    // 嘗試從製造商數據解析心率
    if (advertisement.manufacturerData) {
      const hex = advertisement.manufacturerData.toString('hex');
      console.log(`  📊 Manufacturer data: ${hex}`);
      
      let heartRate = 0;
      
      // 小米手環心率數據解析 - 基於實際數據分析
      if (hex.length >= 12) {
        console.log(`  🔍 Hex analysis: ${hex}`);
        
        // 方法1: 第4個字節 (原 Python 位置)
        const hr1 = parseInt(hex.substring(6, 8), 16);
        
        // 方法2: 第6個字節位置 (發現 4d = 77，接近實際 81)
        const hr2 = parseInt(hex.substring(10, 12), 16);
        
        // 方法3: 其他可能位置
        const hr3 = parseInt(hex.substring(8, 10), 16);
        
        console.log(`  💓 HR candidates: pos3=${hr1}, pos5=${hr2}, pos4=${hr3}`);
        
        // 選擇最合理的心率值 (40-200 BPM 範圍)
        if (hr2 >= 40 && hr2 <= 200) {
          heartRate = hr2;
          console.log(`  ✅ Using HR2 (pos5): ${heartRate}`);
        } else if (hr3 >= 40 && hr3 <= 200) {
          heartRate = hr3;
          console.log(`  ✅ Using HR3 (pos4): ${heartRate}`);
        } else if (hr1 >= 40 && hr1 <= 200) {
          heartRate = hr1;
          console.log(`  ✅ Using HR1 (pos3): ${heartRate}`);
        } else {
          // 如果都不在合理範圍，嘗試其他位置或顯示調試信息
          heartRate = hr2; // 默認使用 hr2 用於調試
          console.log(`  ⚠️  All candidates out of range, using HR2 for debug: ${heartRate}`);
        }
      }
      
      // 廣播心率數據 (即使是 0 也廣播供調試)
      const stats = { min: heartRate, max: heartRate, avg: heartRate };
      
      broadcast({
        type: 'heartRate',
        deviceId: deviceId,
        deviceName: localName,
        heartRate: heartRate,
        rssi: rssi,
        stats: stats,
        timestamp: new Date().toISOString()
      });
      
      console.log(`❤️  ${localName} - HR: ${heartRate} bpm, RSSI: ${rssi} dBm`);
    }
  } else if (advertisement.manufacturerData) {
    // 檢查製造商數據是否有小米 ID
    const hex = advertisement.manufacturerData.toString('hex');
    if (hex.startsWith('5701') || hex.startsWith('0157')) {
      console.log(`🔍 Xiaomi device without Band name: ${localName || 'Unknown'} - ${hex}`);
    }
  }
});

function calculateStats(history) {
  if (history.length === 0) return { min: 0, max: 0, avg: 0 };
  
  const min = Math.min(...history);
  const max = Math.max(...history);
  const avg = history.reduce((a, b) => a + b, 0) / history.length;
  
  return {
    min: min,
    max: max,
    avg: Math.round(avg)
  };
}

console.log('Mi Band Heart Rate Scanner');
console.log('WebSocket server running on ws://localhost:8080');
console.log('Waiting for Bluetooth to be ready...');