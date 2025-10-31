const socket = io();

let currentGroup = null;
let isSending = false;

// DOM Elements
const statusIndicator = document.getElementById('statusIndicator');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const connectBtn = document.getElementById('connectBtn');
const disconnectBtn = document.getElementById('disconnectBtn');
const qrContainer = document.getElementById('qrContainer');
const qrImage = document.getElementById('qrImage');
const groupSelect = document.getElementById('groupSelect');
const refreshGroupsBtn = document.getElementById('refreshGroupsBtn');
const messageInput = document.getElementById('messageInput');
const saveMessageBtn = document.getElementById('saveMessageBtn');
const sendBtn = document.getElementById('sendBtn');
const sendBtnText = document.getElementById('sendBtnText');
const progressContainer = document.getElementById('progressContainer');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');
const resultsContainer = document.getElementById('resultsContainer');
const resultsContent = document.getElementById('resultsContent');

// Socket events
socket.on('status', (data) => {
    updateStatus(data);
});

socket.on('qr', (qrImageData) => {
    qrImage.src = qrImageData;
    qrContainer.style.display = 'block';
    statusText.textContent = 'Scan QR code with WhatsApp';
    // Scroll to QR code so user can see it
    qrContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

socket.on('send-progress', (data) => {
    if (data.total) {
        const percentage = (data.sent / data.total) * 100;
        progressBar.style.width = percentage + '%';
        progressText.textContent = `Sending... ${data.sent} / ${data.total}`;
    }
});

// Update status UI
function updateStatus(data) {
    if (data.ready) {
        statusDot.classList.add('connected');
        statusText.textContent = 'Connected and Ready';
        connectBtn.disabled = true;
        disconnectBtn.disabled = false;
        groupSelect.disabled = false;
        refreshGroupsBtn.disabled = false;
        qrContainer.style.display = 'none';
        loadGroups();
    } else if (data.connected) {
        statusDot.classList.remove('connected');
        statusText.textContent = data.message || 'Connecting...';
        connectBtn.disabled = true;
        // Keep QR code visible if message says to scan it
        if (data.message && data.message.toLowerCase().includes('scan')) {
            // QR container will be shown by the QR event handler
        } else {
            qrContainer.style.display = 'none';
        }
    } else {
        statusDot.classList.remove('connected');
        statusText.textContent = data.message || 'Not Connected';
        connectBtn.disabled = false;
        disconnectBtn.disabled = true;
        groupSelect.disabled = true;
        refreshGroupsBtn.disabled = true;
        sendBtn.disabled = true;
        // Show QR code if message mentions scanning
        if (data.message && data.message.toLowerCase().includes('scan')) {
            // QR will be shown when received
        } else {
            qrContainer.style.display = 'none';
        }
    }
}

// Check initial status
async function checkStatus() {
    try {
        const response = await fetch('/api/status');
        const data = await response.json();
        updateStatus({
            connected: data.connected,
            ready: data.ready,
            message: data.ready ? 'Connected and Ready' : (data.connected ? 'Connecting...' : 'Not Connected')
        });
        
        if (data.ready) {
            loadGroups();
        }
    } catch (error) {
        console.error('Error checking status:', error);
    }
}

// Connect button
connectBtn.addEventListener('click', async () => {
    try {
        // Show loading state
        connectBtn.disabled = true;
        statusText.textContent = 'Initializing...';
        qrContainer.style.display = 'none';
        
        const response = await fetch('/api/connect', { method: 'POST' });
        const data = await response.json();
        
        if (response.ok) {
            statusText.textContent = 'Waiting for QR code...';
            // QR code will appear via socket.io event
        } else {
            alert('Error connecting: ' + (data.error || 'Unknown error'));
            connectBtn.disabled = false;
        }
    } catch (error) {
        alert('Error connecting: ' + error.message);
        connectBtn.disabled = false;
    }
});

// Disconnect button
disconnectBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to disconnect?')) {
        try {
            const response = await fetch('/api/disconnect', { method: 'POST' });
            const data = await response.json();
            console.log(data);
            groupSelect.innerHTML = '<option value="">-- Select a group --</option>';
            resultsContainer.style.display = 'none';
        } catch (error) {
            alert('Error disconnecting: ' + error.message);
        }
    }
});

// Load groups
async function loadGroups() {
    try {
        const response = await fetch('/api/groups');
        if (!response.ok) {
            throw new Error('Failed to load groups');
        }
        
        const groups = await response.json();
        groupSelect.innerHTML = '<option value="">-- Select a group --</option>';
        
        groups.forEach(group => {
            const option = document.createElement('option');
            option.value = group.id;
            option.textContent = group.name;
            groupSelect.appendChild(option);
        });
        
        if (groups.length === 0) {
            groupSelect.innerHTML = '<option value="">No groups found</option>';
        }
    } catch (error) {
        console.error('Error loading groups:', error);
        groupSelect.innerHTML = '<option value="">Error loading groups</option>';
    }
}

// Refresh groups button
refreshGroupsBtn.addEventListener('click', () => {
    loadGroups();
});

// Group selection
groupSelect.addEventListener('change', (e) => {
    currentGroup = e.target.value;
    sendBtn.disabled = !currentGroup || isSending;
});

// Save message
saveMessageBtn.addEventListener('click', async () => {
    const message = messageInput.value.trim();
    if (!message) {
        alert('Please enter a message');
        return;
    }
    
    try {
        const response = await fetch('/api/message', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });
        
        const data = await response.json();
        if (data.success) {
            alert('Message saved!');
        }
    } catch (error) {
        alert('Error saving message: ' + error.message);
    }
});

// Send messages
sendBtn.addEventListener('click', async () => {
    if (!currentGroup) {
        alert('Please select a group');
        return;
    }
    
    const message = messageInput.value.trim();
    if (!message) {
        alert('Please enter a message');
        return;
    }
    
    if (isSending) {
        return;
    }
    
    if (!confirm(`Are you sure you want to send this message to all members of the selected group?`)) {
        return;
    }
    
    isSending = true;
    sendBtn.disabled = true;
    sendBtnText.innerHTML = '<span class="spinner"></span> Sending...';
    
    progressContainer.style.display = 'block';
    progressBar.style.width = '0%';
    progressText.textContent = 'Starting...';
    resultsContainer.style.display = 'none';
    
    try {
        const response = await fetch('/api/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                groupId: currentGroup,
                message: message
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            progressBar.style.width = '100%';
            progressText.textContent = `Complete! Sent: ${data.sent}, Failed: ${data.failed}`;
            
            // Show results
            resultsContainer.style.display = 'block';
            resultsContent.innerHTML = `
                <div style="margin-bottom: 15px;">
                    <strong>Total:</strong> ${data.total}<br>
                    <strong style="color: #28a745;">Sent:</strong> ${data.sent}<br>
                    <strong style="color: #dc3545;">Failed:</strong> ${data.failed}
                </div>
            `;
            
            if (data.results && data.results.length > 0) {
                data.results.forEach(result => {
                    const div = document.createElement('div');
                    div.className = `result-item ${result.success ? 'success' : 'error'}`;
                    div.innerHTML = `
                        <span class="result-name">${result.name}</span>
                        <span class="result-status">${result.success ? '✅ Sent' : '❌ ' + (result.error || 'Failed')}</span>
                    `;
                    resultsContent.appendChild(div);
                });
            }
        } else {
            throw new Error(data.error || 'Failed to send messages');
        }
    } catch (error) {
        alert('Error sending messages: ' + error.message);
        progressText.textContent = 'Error: ' + error.message;
    } finally {
        isSending = false;
        sendBtn.disabled = !currentGroup;
        sendBtnText.textContent = 'Send Messages';
    }
});

// Load saved message on start
async function loadSavedMessage() {
    try {
        const response = await fetch('/api/message');
        const data = await response.json();
        if (data.message) {
            messageInput.value = data.message;
        }
    } catch (error) {
        console.error('Error loading message:', error);
    }
}

// Initialize
checkStatus();
loadSavedMessage();

