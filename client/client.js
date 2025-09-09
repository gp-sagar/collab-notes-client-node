// client/client.js
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');

const PROTO_PATH = path.join(__dirname, '..', 'proto', 'collab.proto');

// keepCase=true to use snake_case field names from .proto in JS too
const packageDef = protoLoader.loadSync(PROTO_PATH, {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true
});
const pkg = grpc.loadPackageDefinition(packageDef);
const PingService = pkg.collab.v1.PingService;

// read --server from CLI (default localhost:50051)
const serverAddr = (process.argv.find(a => a.startsWith('--server=')) || '').split('=')[1] || 'localhost:50051';
const client = new PingService(serverAddr, grpc.credentials.createInsecure());

// 1) Unary call: Ping
client.Ping({ msg: 'hello' }, (err, res) => {
    if (err) {
        console.error('[client] Ping error:', err.message);
    } else {
        console.log(`[client] Ping reply: ${res.msg} @ ${res.timestamp_ms}`);
    }

    // 2) Server-stream: Ticker
    const stream = client.Ticker({ tag: 'node', count: 3, interval_ms: 400 });
    console.log('[client] Ticker stream started...');
    stream.on('data', (reply) => {
        console.log(`[client] Ticker event: ${reply.msg} @ ${reply.timestamp_ms}`);
    });
    stream.on('error', (e) => {
        console.error('[client] Ticker error:', e.message);
    });
    stream.on('end', () => {
        console.log('[client] Ticker stream ended.');
        // exit cleanly
        setTimeout(() => process.exit(0), 50);
    });
});
