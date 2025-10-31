# WhatsApp Bot - Message All Friends

A WhatsApp bot built with `whatsapp-web.js` that allows you to send messages to all your contacts automatically via a beautiful web interface.

## ⚠️ Important Notes

- **Use responsibly**: Only message people who are okay with receiving automated messages
- **Rate limiting**: WhatsApp may temporarily restrict your account if you send too many messages too quickly
- **Terms of Service**: Make sure you comply with WhatsApp's terms of service when using this bot

## 📋 Prerequisites

- Node.js (version 14 or higher)
- npm (comes with Node.js)
- A phone with WhatsApp installed (for initial QR code scan)

## 🚀 Quick Start

### For Mac/Linux:

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Launch the bot:**
   ```bash
   ./launch.sh
   ```
   Or:
   ```bash
   npm start
   ```

### For Windows:

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Launch the bot:**
   - Double-click `launch.bat`, or
   - Run: `npm start`

3. **Open your browser:**
   - The browser should open automatically to `http://localhost:3000`
   - If not, manually open `http://localhost:3000`

## 📱 How to Use the Web Interface

1. **Connect to WhatsApp:**
   - Click the **"Connect"** button
   - A QR code will appear automatically
   - Open WhatsApp on your phone
   - Go to **Settings > Linked Devices**
   - Tap **"Link a Device"** and scan the QR code

2. **Select a Group:**
   - Once connected, select a group from the dropdown

3. **Edit Your Message:**
   - Type your message in the text area
   - Click **"Save Message"** (optional)

4. **Send Messages:**
   - Click **"Send Messages"** to send to all group members
   - Watch the progress bar as messages are sent
   - See results showing success/failures

5. **Disconnect:**
   - Click **"Disconnect"** when you're done

## 🖥️ Mac-Specific Notes

**Making the launch script executable:**

If you get a "permission denied" error when running `./launch.sh`, make it executable:

```bash
chmod +x launch.sh
```

Then run it:
```bash
./launch.sh
```

**Opening the browser automatically:**

The `open` package should automatically open your default browser. If it doesn't:
- Manually open Safari, Chrome, or Firefox
- Navigate to `http://localhost:3000`

## ⚙️ Configuration (Legacy)

> **Note**: The web interface now handles message editing. The `config.js` file is only used for the old command-line bot (`npm run bot`).

If you want to use the command-line bot instead:
- Edit `config.js` to customize settings
- Run `npm run bot` instead of `npm start`

## 📝 How It Works

1. **Web Server**: Express server runs on port 3000
2. **WhatsApp Connection**: Uses `whatsapp-web.js` to connect via QR code
3. **Real-time Updates**: Socket.IO provides live status updates
4. **Group Selection**: Fetches all your WhatsApp groups
5. **Message Sending**: Sends messages to each group member individually
6. **Progress Tracking**: Real-time progress bar and results

## 🛠️ Troubleshooting

### Mac-Specific Issues:

- **"Permission denied" when running launch.sh**: 
  ```bash
  chmod +x launch.sh
  ```

- **Browser doesn't open automatically**: 
  - Manually open Safari/Chrome and go to `http://localhost:3000`

- **"command not found: npm"**: 
  - Install Node.js from [nodejs.org](https://nodejs.org/)
  - Or use Homebrew: `brew install node`

### General Issues:

- **QR Code not appearing in web interface**: 
  - Click "Connect" button and wait a few seconds
  - Make sure you're connected to the internet
  - Try clicking "Disconnect" then "Connect" again

- **Authentication fails**: 
  - Try deleting the `.wwebjs_auth` folder and scanning again
  - Make sure you're using the latest version of WhatsApp on your phone

- **Messages not sending**: 
  - Check your internet connection
  - Make sure you haven't been rate limited by WhatsApp
  - Wait a bit and try again

- **Error: puppeteer**: 
  - Run `npm install` again
  - On Mac, you might need: `xcode-select --install`

- **Port 3000 already in use**: 
  - Close other applications using port 3000
  - Or change the port: `PORT=3001 npm start`

## 📦 Files

- `server.js` - Web server with API endpoints
- `public/index.html` - Web interface HTML
- `public/app.js` - Frontend JavaScript
- `public/style.css` - Stylesheet
- `bot.js` - Legacy command-line bot script
- `config.js` - Configuration file (for legacy bot)
- `launch.sh` - Mac/Linux launcher script
- `launch.bat` - Windows launcher script
- `package.json` - Dependencies and project info

## ⚠️ Disclaimer

This bot is for educational purposes. Make sure to:
- Respect WhatsApp's Terms of Service
- Only message contacts who are okay with automated messages
- Use responsibly and don't spam

## 📄 License

ISC

