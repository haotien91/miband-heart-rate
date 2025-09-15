# Mi Band Heart Rate Monitor

實時監控小米手環心率數據的 Next.js + Python FastAPI 應用程式，使用藍牙低功耗廣播（無需配對）。

## 專案目的

解決嵌入式系統（如 NXP imx.93）上 Mi Band 7 藍牙連接問題：
- Node.js Noble 在 ARM 系統上經常失敗
- Python Bleak 對嵌入式系統支援更好
- 提供雙後端選擇：Node.js（macOS/開發）+ Python（嵌入式/生產）

## 架構選擇

### 選項 1：Node.js 後端（開發用）
```
Mi Band → Node.js (Noble) → WebSocket → Next.js Frontend
```

### 選項 2：Python 後端（嵌入式/生產用）
```
Mi Band → Python (Bleak) → FastAPI/SSE → Next.js Frontend
```

## 主要功能

- 💓 **即時心率監控** - 從 Mi Band 4-10 獲取即時心率數據
- 📱 **多設備選擇** - 支援同時檢測多個 Mi Band 設備
- 📊 **統計數據** - 顯示最小值、最大值、平均值
- 📈 **即時圖表** - 心率趨勢視覺化
- 🔗 **雙重連線** - WebSocket 或 Server-Sent Events
- 🖥️ **跨平台** - macOS/Linux/Windows + ARM 嵌入式系統

## 快速開始

### 安裝依賴
```bash
npm install
```

### 選項 1：使用 Node.js 後端
```bash
# 同時啟動 Node.js 後端和前端
npm run dev:full

# 或分別啟動
npm run scanner  # Node.js 藍牙掃描後端
npm run dev      # Next.js 前端
```

### 選項 2：使用 Python 後端
```bash
# 安裝 Python 依賴
cd backend-python
pip install -r requirements.txt
cd ..

# 同時啟動 Python 後端和前端
npm run dev:python

# 或分別啟動
npm run python-backend  # Python FastAPI 後端
npm run dev             # Next.js 前端
```

### 開啟瀏覽器
```
http://localhost:3000
```

## 使用步驟

1. **啟動 Mi Band 心率測量**
   - 開啟米動健康/Zepp Life app
   - 開始運動或手動測量心率

2. **選擇設備**
   - 應用程式自動掃描 Mi Band 設備
   - 點擊你的設備開始監控

3. **查看數據**
   - 即時心率顯示
   - 統計數據和趨勢圖表

## 後端技術對比

### Node.js 後端
**優點：**
- ✅ 開發簡單，單一語言環境
- ✅ WebSocket 延遲較低

**缺點：**
- ❌ ARM 系統相容性問題
- ❌ Noble 庫依賴複雜

### Python 後端
**優點：**
- ✅ 嵌入式系統支援更好
- ✅ Bleak 庫維護更活躍
- ✅ 編譯依賴更少

**缺點：**
- ⚠️ 需要額外的 Python 環境
- ⚠️ HTTP/SSE 延遲稍高

## 目錄結構

```
miband-hr-monitor/
├── app/                    # Next.js 前端
├── components/             # React 組件
│   ├── HeartRateMonitor.jsx      # Node.js 版本
│   └── HeartRateMonitorNew.jsx   # Python 版本
├── lib/                    # 前端服務
│   ├── bluetooth-service.js      # WebSocket 客戶端
│   └── api-service.js            # REST API 客戶端
├── server/                 # Node.js 後端
│   └── bluetooth-scanner.js
├── backend-python/         # Python 後端
│   ├── main.py            # FastAPI 應用程式
│   ├── run.py             # 啟動腳本
│   └── requirements.txt   # Python 依賴
└── package.json           # Node.js 依賴和腳本
```

## API 端點（Python 後端）

### 設備管理
- `GET /api/devices` - 獲取已檢測的設備列表
- `POST /api/devices/{device_id}/select` - 選擇設備進行監控

### 心率數據
- `GET /api/heartrate/current` - 獲取目前心率
- `GET /api/heartrate/stream` - Server-Sent Events 即時數據流
- `GET /api/heartrate/history/{device_id}` - 獲取歷史數據

### 掃描控制
- `GET /api/scanning/status` - 獲取掃描狀態
- `POST /api/scanning/restart` - 重新啟動掃描

## 嵌入式系統部署

### NXP imx.93 或其他 ARM 系統

1. **安裝 Python 3.8+**
2. **安裝依賴**：
   ```bash
   cd backend-python
   pip install -r requirements.txt
   ```
3. **啟動後端**：
   ```bash
   python run.py
   ```
4. **建置前端**：
   ```bash
   npm run build
   npm start
   ```

### 權限設定（Linux）
```bash
# 藍牙權限
sudo usermod -a -G bluetooth $USER

# 或使用 sudo 執行
sudo python backend-python/run.py
```

## 故障排除

**Node.js 後端問題**
- 在 ARM 系統上編譯失敗 → 使用 Python 後端
- `xpc-connection` 錯誤 → 安裝 @abandonware/noble

**Python 後端問題**
- 藍牙權限問題 → 使用 sudo 或加入 bluetooth 群組
- 模組找不到 → 確認虛擬環境已啟動

**共同問題**
- 未檢測到設備 → 確保 Mi Band 正在測量心率
- 連線失敗 → 檢查後端是否正在運行

## 開發指令

```bash
# Node.js 版本
npm run dev:full     # Node.js 後端 + 前端
npm run scanner      # 只啟動 Node.js 後端
npm run dev          # 只啟動前端

# Python 版本
npm run dev:python   # Python 後端 + 前端
npm run python-backend  # 只啟動 Python 後端

# 其他
npm run build        # 建置生產版本
npm run lint         # 程式碼檢查
```

## 授權

MIT License