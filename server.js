const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const { Client, LocalAuth } = require('whatsapp-web.js');
const QRCode = require('qrcode');
const open = require('open');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Serve static files
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Store bot state
let client = null;
let isConnected = false;
let isReady = false;
let currentGroup = null;
let currentMessage = 'Hello! This is an automated message from my WhatsApp bot. Hope you\'re doing well! 😊';

// Initialize WhatsApp client
function initializeClient() {
    if (client) {
        return; // Already initialized
    }

    client = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: {
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
            ]
        }
    });

    // QR Code generation
    client.on('qr', async (qr) => {
        try {
            console.log('📱 Generating QR code...');
            const qrCodeImage = await QRCode.toDataURL(qr, {
                errorCorrectionLevel: 'M',
                type: 'image/png',
                quality: 0.92,
                margin: 1,
                color: {
                    dark: '#000000',
                    light: '#FFFFFF'
                }
            });
            console.log('✅ QR code generated, sending to clients...');
            io.emit('qr', qrCodeImage);
            io.emit('status', { 
                connected: false, 
                ready: false, 
                message: 'Scan QR code with WhatsApp' 
            });
        } catch (err) {
            console.error('Error generating QR code:', err);
            io.emit('status', { 
                connected: false, 
                ready: false, 
                message: 'Error generating QR code: ' + err.message 
            });
        }
    });

    // Authentication events
    client.on('authenticated', () => {
        console.log('🔐 Authenticated!');
        io.emit('status', { 
            connected: true, 
            ready: false, 
            message: 'Authenticated! Waiting for connection...' 
        });
    });

    client.on('auth_failure', (msg) => {
        console.error('❌ Authentication failed:', msg);
        io.emit('status', { 
            connected: false, 
            ready: false, 
            message: 'Authentication failed: ' + msg 
        });
    });

    // Ready event
    client.on('ready', () => {
        console.log('✅ WhatsApp Bot is ready!');
        isConnected = true;
        isReady = true;
        io.emit('status', { 
            connected: true, 
            ready: true, 
            message: 'Connected and ready!' 
        });
    });

    // Disconnected event
    client.on('disconnected', (reason) => {
        console.log('⚠️ Client disconnected:', reason);
        isConnected = false;
        isReady = false;
        io.emit('status', { 
            connected: false, 
            ready: false, 
            message: 'Disconnected: ' + reason 
        });
    });

    client.initialize();
}

// API Routes
app.get('/api/status', (req, res) => {
    res.json({
        connected: isConnected,
        ready: isReady,
        hasClient: client !== null
    });
});

app.get('/api/groups', async (req, res) => {
    try {
        if (!isReady || !client) {
            return res.status(400).json({ error: 'Not connected or ready' });
        }

        const chats = await client.getChats();
        const groups = chats
            .filter(chat => chat.isGroup)
            .map(group => ({
                id: group.id._serialized,
                name: group.name
            }));

        res.json(groups);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/message', (req, res) => {
    const { message } = req.body;
    if (message) {
        currentMessage = message;
        res.json({ success: true, message: 'Message updated' });
    } else {
        res.status(400).json({ error: 'Message is required' });
    }
});

app.get('/api/message', (req, res) => {
    res.json({ message: currentMessage });
});

app.post('/api/send', async (req, res) => {
    try {
        if (!isReady || !client) {
            return res.status(400).json({ error: 'Not connected or ready' });
        }

        const { groupId, message } = req.body;
        
        if (!groupId) {
            return res.status(400).json({ error: 'Group ID is required' });
        }

        const sendMessage = message || currentMessage;

        // Get the group
        const chats = await client.getChats();
        const group = chats.find(chat => 
            chat.isGroup && chat.id._serialized === groupId
        );

        if (!group) {
            return res.status(404).json({ error: 'Group not found' });
        }

        // Get participants
        let participants = [];
        
        if (group.groupMetadata && group.groupMetadata.participants) {
            participants = group.groupMetadata.participants;
        } else if (group.participants && Array.isArray(group.participants)) {
            participants = group.participants;
        } else {
            // Try to get fresh data
            try {
                const groupChat = await client.getChatById(group.id._serialized);
                if (groupChat && groupChat.groupMetadata && groupChat.groupMetadata.participants) {
                    participants = groupChat.groupMetadata.participants;
                }
            } catch (e) {
                return res.status(500).json({ error: 'Could not fetch group members: ' + e.message });
            }
        }

        if (participants.length === 0) {
            return res.status(404).json({ error: 'No participants found in group' });
        }

        // Get your own ID to filter yourself out
        let myId = null;
        try {
            if (client.info && client.info.wid) {
                myId = client.info.wid.user || client.info.wid._serialized?.split('@')[0];
            }
        } catch (e) {
            // Continue anyway
        }

        // Send messages
        const results = [];
        
        for (const participant of participants) {
            try {
                let participantId = participant.id?._serialized || participant.id;
                
                // Skip yourself
                if (myId && participantId && participantId.includes(myId)) {
                    continue;
                }

                const idParts = participantId.split('@');
                const userId = idParts[0];
                const contactId = `${userId}@c.us`;

                await client.sendMessage(contactId, sendMessage);
                
                const name = participant.name || participant.pushName || participant.id?.user || userId || 'Unknown';
                results.push({ success: true, name, id: contactId });
                
                // Emit progress
                io.emit('send-progress', { 
                    success: true, 
                    name, 
                    total: participants.length,
                    sent: results.length 
                });

                // Delay to avoid rate limiting
                await new Promise(resolve => setTimeout(resolve, 2000));

            } catch (error) {
                const name = participant.name || participant.pushName || participant.id?.user || 'Unknown';
                results.push({ success: false, name, error: error.message });
                
                io.emit('send-progress', { 
                    success: false, 
                    name, 
                    error: error.message 
                });
            }
        }

        const successCount = results.filter(r => r.success).length;
        const failCount = results.filter(r => !r.success).length;

        res.json({
            success: true,
            total: participants.length,
            sent: successCount,
            failed: failCount,
            results
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/connect', async (req, res) => {
    if (client && isReady) {
        return res.json({ success: true, message: 'Already connected' });
    }
    
    // If client exists but not ready, destroy it first
    if (client) {
        try {
            await client.destroy();
            client = null;
            isConnected = false;
            isReady = false;
        } catch (err) {
            console.error('Error destroying old client:', err);
        }
    }
    
    initializeClient();
    io.emit('status', { 
        connected: false, 
        ready: false, 
        message: 'Initializing... Please wait for QR code' 
    });
    
    res.json({ success: true, message: 'Connecting...' });
});

app.post('/api/disconnect', async (req, res) => {
    try {
        if (client) {
            await client.logout();
            await client.destroy();
            client = null;
            isConnected = false;
            isReady = false;
            io.emit('status', { 
                connected: false, 
                ready: false, 
                message: 'Disconnected' 
            });
            res.json({ success: true, message: 'Disconnected successfully' });
        } else {
            res.json({ success: true, message: 'Already disconnected' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Socket.IO connection
io.on('connection', (socket) => {
    console.log('Client connected');
    
    // Send current status
    socket.emit('status', { 
        connected: isConnected, 
        ready: isReady, 
        message: isReady ? 'Connected and ready!' : (isConnected ? 'Connecting...' : 'Not connected') 
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected');
    });
});

const PORT = process.env.PORT || 3000;
const url = `http://localhost:${PORT}`;

server.listen(PORT, () => {
    console.log(`🌐 Server running on ${url}`);
    console.log('📱 Opening browser...');
    
    // Open browser automatically
    open(url).catch(err => {
        console.log('⚠️ Could not open browser automatically. Please open manually:', url);
    });
});

