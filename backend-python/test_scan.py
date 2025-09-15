#!/usr/bin/env python3
"""
Simple BLE scanner test to verify Bleak functionality
"""
import asyncio
from bleak import BleakScanner

async def test_scan():
    print("🔍 Testing BLE scanning with Bleak...")

    def callback(device, advertisement_data):
        name = advertisement_data.local_name or "Unknown"
        print(f"📱 Found: {name} ({device.address}) RSSI: {advertisement_data.rssi}dBm")

    scanner = BleakScanner(detection_callback=callback)

    print("▶️ Starting scan for 10 seconds...")
    await scanner.start()
    await asyncio.sleep(10)
    await scanner.stop()
    print("⏹️ Scan complete")

if __name__ == "__main__":
    asyncio.run(test_scan())