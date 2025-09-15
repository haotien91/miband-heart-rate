# Mi Band Heart Rate Monitor

實時監控小米手環心率數據的 Next.js 應用程式，使用藍牙低功耗廣播（無需配對）。

## 專案目的

大多數現有的 Mi Band 專案無法正確連接 Mi Band 7，主要問題包括：

- 心率數據解析邏輯錯誤
- Noble 庫版本過舊
- 設備檢測方法不正確

本專案解決了這些問題，提供可正常運作的 Mi Band 7 心率監控解決方案。

## 主要功能

- 💓 **即時心率監控** - 從 Mi Band 4-10 獲取即時心率數據
- 📱 **多設備選擇** - 支援同時檢測多個 Mi Band 設備
- 📊 **統計數據** - 顯示最小值、最大值、平均值
- 📈 **即時圖表** - 心率趨勢視覺化
- 🔗 **WebSocket 連線** - 即時數據串流

## 技術架構

- **前端**: Next.js 15 + React 19 + TypeScript
- **後端**: Node.js + @abandonware/noble
- **通訊**: WebSocket 即時數據傳輸
- **UI**: Tailwind CSS + Lucide React 圖標
- **圖表**: Recharts

## 安裝使用

### 系統需求

- Node.js 18+
- 藍牙適配器
- Mi Band 4/5/6/7/8/9/10
- macOS/Linux/Windows

### 快速開始

```bash
# 安裝依賴
npm install

# 同時啟動前後端
npm run dev:full

# 開啟瀏覽器
http://localhost:3000
```

### 使用步驟

1. **啟動 Mi Band 心率測量**

   - 開啟米動健康 app
   - 開始運動或手動測量心率
2. **選擇設備**

   - 應用程式自動掃描 Mi Band 設備
   - 點擊你的設備開始監控
3. **查看數據**

   - 即時心率顯示
   - 統計數據和趨勢圖表

## 核心技術實現

### 心率數據解析（針對 Mi Band 7 修正）

```javascript
// 正確的解析方法
const hex = manufacturerData.toString('hex');
const heartRateHex = hex.substring(10, 12); // 第6個字節
const heartRate = parseInt(heartRateHex, 16);

// 範例：570102020150ff... → "50" = 80 BPM
```

### 設備檢測

```javascript
// 主要檢測方法：設備名稱
const isMiBand = localName && (
  localName.includes('Xiaomi Smart Band') ||
  localName.includes('Mi Smart Band')
);

// 備用檢測：製造商數據
if (hex.startsWith('5701') || hex.startsWith('0157')) {
  // 小米公司 ID
}
```

## 故障排除

**未檢測到設備**

- 確保 Mi Band 正在測量心率
- 檢查藍牙權限（Linux 可能需要 sudo）
- 確認手環未連接手機

**WebSocket 連線失敗**

- 確認後端正在運行：`npm run scanner`
- 檢查 8080 端口是否被占用

**心率數值錯誤**

- 本專案已修正此問題（其他專案常見問題）

## 開發指令

```bash
npm run dev          # 只啟動前端
npm run scanner      # 只啟動藍牙掃描後端
npm run dev:full     # 同時啟動前後端
npm run build        # 建置生產版本
npm run lint         # 程式碼檢查
```
