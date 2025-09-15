class BluetoothService {
  constructor() {
    this.ws = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 3000;
    this.listeners = new Map();
  }

  connect(url = 'ws://localhost:8080') {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(url);

        this.ws.onopen = () => {
          console.log('WebSocket connected to:', url);
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this.emit('connected');
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            this.emit('message', data);
            this.emit(data.type, data);
          } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('WebSocket disconnected:', event.reason);
          this.isConnected = false;
          this.emit('disconnected', event);
          
          // Auto-reconnect if not manually closed
          if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.scheduleReconnect(url);
          }
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.emit('error', error);
          reject(error);
        };

      } catch (error) {
        reject(error);
      }
    });
  }

  scheduleReconnect(url) {
    this.reconnectAttempts++;
    console.log(`Scheduling reconnect attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${this.reconnectInterval}ms`);
    
    setTimeout(() => {
      this.emit('reconnecting', this.reconnectAttempts);
      this.connect(url).catch(error => {
        console.error('Reconnect failed:', error);
      });
    }, this.reconnectInterval);
  }

  subscribeToDevice(deviceId) {
    if (this.isConnected && this.ws) {
      const message = {
        type: 'subscribe',
        deviceId: deviceId
      };
      this.ws.send(JSON.stringify(message));
      console.log('Subscribed to device:', deviceId);
    } else {
      console.warn('Cannot subscribe: WebSocket not connected');
    }
  }

  unsubscribe() {
    if (this.isConnected && this.ws) {
      const message = {
        type: 'unsubscribe'
      };
      this.ws.send(JSON.stringify(message));
      console.log('Unsubscribed from all devices');
    }
  }

  send(data) {
    if (this.isConnected && this.ws) {
      this.ws.send(JSON.stringify(data));
    } else {
      console.warn('Cannot send: WebSocket not connected');
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close(1000, 'Manual disconnect');
      this.ws = null;
      this.isConnected = false;
    }
  }

  // Event emitter functionality
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error in event callback:', error);
        }
      });
    }
  }

  // Utility methods
  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts,
      readyState: this.ws ? this.ws.readyState : WebSocket.CLOSED
    };
  }

  // Promise-based methods for React hooks
  waitForConnection(timeout = 5000) {
    return new Promise((resolve, reject) => {
      if (this.isConnected) {
        resolve();
        return;
      }

      const timeoutId = setTimeout(() => {
        this.off('connected', onConnected);
        reject(new Error('Connection timeout'));
      }, timeout);

      const onConnected = () => {
        clearTimeout(timeoutId);
        resolve();
      };

      this.on('connected', onConnected);
    });
  }

  waitForDevices(timeout = 10000) {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.off('devices', onDevices);
        reject(new Error('Devices timeout'));
      }, timeout);

      const onDevices = (data) => {
        clearTimeout(timeoutId);
        resolve(data.devices);
      };

      this.on('devices', onDevices);
    });
  }
}

// Singleton instance
const bluetoothService = new BluetoothService();

export default bluetoothService;