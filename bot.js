const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const config = require('./config');

// Initialize the client
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
        ]
    }
});

// Generate QR code for authentication
client.on('qr', (qr) => {
    console.log('📱 Scan this QR code with WhatsApp:');
    qrcode.generate(qr, { small: true });
    console.log('\nWaiting for authentication...\n');
});

// Handle authentication events
client.on('ready', async () => {
    console.log('✅ WhatsApp Bot is ready!');
    
    try {
        const message = process.env.MESSAGE || config.MESSAGE;
        let contactsToMessage = [];
        
        if (config.MODE === 'group') {
            // Mode: Message all members of a specific group
            console.log(`📋 Looking for group: "${config.GROUP_NAME}"\n`);
            
            // Get all chats
            const chats = await client.getChats();
            
            // Find the specific group
            const group = chats.find(chat => 
                chat.isGroup && 
                chat.name && 
                chat.name.toLowerCase().includes(config.GROUP_NAME.toLowerCase())
            );
            
            if (!group) {
                console.log('❌ Group not found!');
                console.log('\nAvailable groups:');
                const groups = chats.filter(chat => chat.isGroup);
                groups.forEach(g => console.log(`  - ${g.name}`));
                console.log('\n💡 Tip: Make sure GROUP_NAME in config.js matches exactly (or partially) with the group name.');
                return;
            }
            
            console.log(`✅ Found group: "${group.name}"`);
            console.log(`📋 Fetching group members...\n`);
            
            // Get all participants from the group
            let participants = [];
            
            // Try multiple methods to get participants
            try {
                // Method 1: Check if groupMetadata exists and has participants
                if (group.groupMetadata && group.groupMetadata.participants) {
                    participants = group.groupMetadata.participants;
                    console.log('✅ Got participants from group.groupMetadata.participants');
                }
                // Method 2: Check if participants exist directly on group
                else if (group.participants && Array.isArray(group.participants)) {
                    participants = group.participants;
                    console.log('✅ Got participants from group.participants');
                }
                // Method 3: Try to fetch chat by ID (if getChatById exists)
                else if (typeof client.getChatById === 'function') {
                    try {
                        const groupChat = await client.getChatById(group.id._serialized);
                        if (groupChat && groupChat.groupMetadata && groupChat.groupMetadata.participants) {
                            participants = groupChat.groupMetadata.participants;
                            console.log('✅ Got participants using getChatById');
                        }
                    } catch (e) {
                        // getChatById failed, continue to next method
                    }
                }
            } catch (err) {
                console.error('⚠️ Error in initial fetch attempt:', err.message);
            }
            
            // If still no participants, try to access them via the group's getParticipants method
            if (!participants || participants.length === 0) {
                try {
                    // Some versions might have this method
                    if (typeof group.fetchGroupMembers === 'function') {
                        participants = await group.fetchGroupMembers();
                        console.log('✅ Got participants using fetchGroupMembers');
                    }
                } catch (err) {
                    console.error('⚠️ fetchGroupMembers failed:', err.message);
                }
            }
            
            if (!participants || participants.length === 0) {
                console.log('❌ No participants found in the group');
                console.log('💡 Debug info - Group object keys:', Object.keys(group));
                if (group.groupMetadata) {
                    console.log('   GroupMetadata keys:', Object.keys(group.groupMetadata));
                }
                return;
            }
            
            console.log(`Found ${participants.length} participants\n`);
            
            // Convert participants to contact format for messaging
            contactsToMessage = participants.map(participant => {
                // Handle different participant object formats
                let participantId, participantName;
                
                if (typeof participant === 'string') {
                    participantId = participant;
                    participantName = participant.split('@')[0];
                } else if (participant.id) {
                    participantId = participant.id._serialized || participant.id;
                    participantName = participant.name || participant.pushName || participant.id.user || participant.id._serialized?.split('@')[0] || 'Unknown';
                } else {
                    participantId = participant;
                    participantName = 'Unknown';
                }
                
                const idParts = participantId.split('@');
                const userId = idParts[0];
                
                return {
                    id: { 
                        _serialized: `${userId}@c.us`,
                        user: userId
                    },
                    name: participantName || userId || 'Unknown'
                };
            });
            
            // Filter out yourself if client.info is available
            try {
                if (client.info && client.info.wid) {
                    const myId = client.info.wid.user || client.info.wid._serialized?.split('@')[0];
                    if (myId) {
                        contactsToMessage = contactsToMessage.filter(contact => contact.id.user !== myId);
                    }
                }
            } catch (err) {
                // If we can't get our own ID, continue anyway
            }
            
            console.log(`Found ${contactsToMessage.length} members in the group\n`);
            console.log('Members to message:');
            contactsToMessage.forEach(m => console.log(`  - ${m.name}`));
            console.log('');
            
        } else {
            // Mode: Message individual contacts
            console.log('📋 Fetching contacts...\n');
            
            // Get all chats (which includes contacts you've messaged)
            const chats = await client.getChats();
            
            // Filter to get only individual chats (not groups)
            const contacts = chats.filter(chat => chat.isGroup === false);
            
            console.log(`Found ${contacts.length} contacts\n`);
            
            // Filter contacts if configured
            contactsToMessage = contacts;
            if (config.FILTER_CONTACTS.length > 0) {
                contactsToMessage = contacts.filter(chat => 
                    config.FILTER_CONTACTS.some(name => 
                        (chat.name || '').toLowerCase().includes(name.toLowerCase())
                    )
                );
            }
        }
        
        if (contactsToMessage.length === 0) {
            console.log('⚠️ No contacts to message!');
            return;
        }
        
        console.log('🚀 Starting to send messages...\n');
        console.log('Message text:', message);
        console.log(`Total recipients: ${contactsToMessage.length}`);
        console.log('─'.repeat(50));
        
        let successCount = 0;
        let failCount = 0;
        
        // Send message to each contact
        for (const contact of contactsToMessage) {
            try {
                const contactId = contact.id._serialized;
                const contactName = contact.name || contact.id.user || 'Unknown';
                
                await client.sendMessage(contactId, message);
                console.log(`✅ Sent to: ${contactName}`);
                successCount++;
                
                // Add a delay to avoid rate limiting
                await new Promise(resolve => setTimeout(resolve, config.DELAY_BETWEEN_MESSAGES));
                
            } catch (error) {
                const contactName = contact.name || contact.id.user || 'Unknown';
                console.log(`❌ Failed to send to: ${contactName} - ${error.message}`);
                failCount++;
            }
        }
        
        console.log('\n' + '─'.repeat(50));
        console.log(`✅ Successfully sent: ${successCount} messages`);
        console.log(`❌ Failed: ${failCount} messages`);
        console.log('\n✨ Done!');
        
    } catch (error) {
        console.error('❌ Error:', error);
    }
    
    // Keep the client running
    console.log('\nBot is still running. Press Ctrl+C to exit.');
});

client.on('authenticated', () => {
    console.log('🔐 Authenticated!');
});

client.on('auth_failure', (msg) => {
    console.error('❌ Authentication failed:', msg);
});

client.on('disconnected', (reason) => {
    console.log('⚠️ Client disconnected:', reason);
});

// Start the client
console.log('🚀 Starting WhatsApp Bot...\n');
client.initialize();

