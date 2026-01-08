const io = require('socket.io-client');

console.log('🧪 Testing WebSocket Connection...\n');

// Connect to the server
const socket = io('http://localhost:5000', {
    transports: ['websocket', 'polling']
});

socket.on('connect', () => {
    console.log('✅ Connected to WebSocket server');
    console.log(`   Socket ID: ${socket.id}\n`);

    // Test user join
    const testUserId = 'test-user-123';
    socket.emit('user:join', testUserId);
    console.log(`📤 Sent user:join event with ID: ${testUserId}`);

    // Test sending a message
    setTimeout(() => {
        const testMessage = {
            senderID: testUserId,
            receiverID: 'test-receiver-456',
            senderUsername: 'TestSender',
            receiverUsername: 'TestReceiver',
            message: 'Hello from WebSocket test!'
        };
        
        console.log('\n📤 Sending test message...');
        socket.emit('message:send', testMessage);
    }, 1000);

    // Test typing indicator
    setTimeout(() => {
        console.log('\n📤 Testing typing indicator...');
        socket.emit('typing:start', {
            receiverID: 'test-receiver-456',
            senderUsername: 'TestSender'
        });
        
        setTimeout(() => {
            socket.emit('typing:stop', {
                receiverID: 'test-receiver-456'
            });
        }, 2000);
    }, 3000);

    // Disconnect after tests
    setTimeout(() => {
        console.log('\n👋 Disconnecting...');
        socket.disconnect();
        process.exit(0);
    }, 6000);
});

socket.on('user:online', (data) => {
    console.log('📥 User online event received:', data);
});

socket.on('message:sent', (data) => {
    console.log('✅ Message sent confirmation received');
    console.log('   Message:', data.message);
    console.log('   Date:', data.date);
});

socket.on('message:receive', (data) => {
    console.log('📥 Message received:', data);
});

socket.on('message:error', (data) => {
    console.error('❌ Message error:', data);
});

socket.on('typing:show', (data) => {
    console.log('⌨️  Typing indicator shown:', data);
});

socket.on('typing:hide', () => {
    console.log('⌨️  Typing indicator hidden');
});

socket.on('user:offline', (data) => {
    console.log('📥 User offline event received:', data);
});

socket.on('connect_error', (error) => {
    console.error('❌ Connection error:', error.message);
    process.exit(1);
});

socket.on('disconnect', (reason) => {
    console.log('\n❌ Disconnected:', reason);
});

// Handle process termination
process.on('SIGINT', () => {
    console.log('\n\n🛑 Test interrupted');
    socket.disconnect();
    process.exit(0);
});

