// Configuration file for the WhatsApp bot

module.exports = {
    // Custom message to send to all contacts
    // You can modify this message as needed
    MESSAGE: 'Up',
    
    // Delay between messages (in milliseconds)
    // Increase this if you're getting rate limited
    DELAY_BETWEEN_MESSAGES: 2000, // 2 seconds
    
    // MODE: 'group' to message all members of a specific group, or 'contacts' to message individual contacts
    MODE: 'group', // 'group' or 'contacts'
    
    // Group name to message all members of (only used when MODE is 'group')
    // Enter the exact group name as it appears in WhatsApp
    GROUP_NAME: 'SyrupVillage CP', // Replace with your actual group name
    
    // Filter contacts by name (only used when MODE is 'contacts')
    // Example: ['John', 'Jane'] will only message contacts with these names
    FILTER_CONTACTS: [], // Empty array = message all contacts
};

