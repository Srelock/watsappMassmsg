# Mac Installation Guide

## Quick Start for Mac Users

### Step 1: Install Node.js (if not already installed)

**Option A: Download from website**
- Visit [nodejs.org](https://nodejs.org/)
- Download the macOS installer
- Run the installer and follow the instructions

**Option B: Using Homebrew** (recommended for developers)
```bash
brew install node
```

Verify installation:
```bash
node --version
npm --version
```

### Step 2: Navigate to Project Directory

```bash
cd /path/to/Watsapp
```

### Step 3: Install Dependencies

```bash
npm install
```

This will install all required packages (Express, Socket.IO, whatsapp-web.js, etc.)

### Step 4: Make Launch Script Executable

```bash
chmod +x launch.sh
```

### Step 5: Run the Application

**Option A: Use the launch script**
```bash
./launch.sh
```

**Option B: Use npm directly**
```bash
npm start
```

### Step 6: Open Browser

The browser should open automatically. If it doesn't:
- Open Safari, Chrome, or Firefox
- Navigate to: `http://localhost:3000`

### Step 7: Connect WhatsApp

1. Click **"Connect"** button in the web interface
2. Wait for QR code to appear
3. Open WhatsApp on your phone
4. Go to **Settings > Linked Devices**
5. Tap **"Link a Device"**
6. Scan the QR code

## Troubleshooting

### Permission Issues

If you get "Permission denied" when running `./launch.sh`:
```bash
chmod +x launch.sh
```

### Browser Not Opening

The `open` package should work automatically. If not:
- Manually open `http://localhost:3000` in your browser

### Puppeteer Issues

If you get errors related to Chromium/Puppeteer:
```bash
xcode-select --install
```

### Port Already in Use

If port 3000 is taken:
```bash
PORT=3001 npm start
```
Then open `http://localhost:3001`

## Need Help?

Check the main [README.md](README.md) for more details and troubleshooting tips.

