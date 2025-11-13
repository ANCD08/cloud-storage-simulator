const { StorageVirtualNetwork } = require('./storage_virtual_network');

// Main simulation function
async function runSimulation() {
    console.log('🚀 Starting Cloud Storage Simulation\n');
    
    // Create virtual network
    const network = new StorageVirtualNetwork();
    
    // Add storage nodes to the network
    console.log('\n📋 Creating Storage Nodes...');
    network.addNode('node-us-east-1', 4, 16, 500, 1000);  // 4vCPU, 16GB RAM, 500GB, 1Gbps
    network.addNode('node-us-west-1', 4, 16, 500, 1000);
    network.addNode('node-eu-central-1', 4, 16, 500, 1000);
    network.addNode('node-asia-pacific-1', 4, 16, 500, 1000);
    
    // Create network topology
    console.log('\n🔗 Establishing Network Connections...');
    network.connectNodes('node-us-east-1', 'node-us-west-1', 50, 1000);
    network.connectNodes('node-us-east-1', 'node-eu-central-1', 100, 1000);
    network.connectNodes('node-us-west-1', 'node-asia-pacific-1', 150, 1000);
    network.connectNodes('node-eu-central-1', 'node-asia-pacific-1', 200, 1000);
    
    // Display initial network status
    console.log('\n📊 Initial Network Status:');
    console.log(JSON.stringify(network.getNetworkStatus(), null, 2));
    
    // Simulate file transfers
    console.log('\n🔄 Simulating File Transfers...');
    
    try {
        // Transfer 1: Small file (5MB)
        await network.transferFile(
            'node-us-east-1',
            'node-us-west-1',
            'file-small-001',
            'document.pdf',
            5 * 1024 * 1024 // 5MB
        );
        
        // Transfer 2: Medium file (50MB)
        await network.transferFile(
            'node-us-west-1',
            'node-asia-pacific-1',
            'file-medium-001',
            'backup.zip',
            50 * 1024 * 1024 // 50MB
        );
        
        // Transfer 3: Large file (200MB)
        await network.transferFile(
            'node-eu-central-1',
            'node-us-east-1',
            'file-large-001',
            'database_dump.sql',
            200 * 1024 * 1024 // 200MB
        );
        
    } catch (error) {
        console.error('❌ Transfer error:', error.message);
    }
    
    // Display node-specific information
    console.log('\n🔍 Node Details:');
    for (const nodeId of network.listNodes()) {
        const node = network.getNode(nodeId);
        console.log(`\n--- ${nodeId} ---`);
        console.log('Status:', node.getNodeStatus());
        console.log('Active Transfers:', node.getActiveTransfers());
        console.log('Stored Files:', node.getStoredFiles());
    }
    
    // Display final network status
    console.log('\n📊 Final Network Status:');
    const finalStatus = network.getNetworkStatus();
    console.log(JSON.stringify(finalStatus, null, 2));
    
    // Demonstrate path finding
    console.log('\n🧭 Network Path Finding:');
    const path = network.findPath('node-us-east-1', 'node-asia-pacific-1');
    console.log(`Path from US-East to Asia-Pacific: ${path ? path.join(' → ') : 'No path found'}`);
    
    // Cleanup demonstration
    console.log('\n🧹 Demonstration Cleanup...');
    const node = network.getNode('node-us-east-1');
    node.deleteFile('file-small-001');
    
    console.log('\n✅ Simulation Completed!');
}

// Run the simulation
runSimulation().catch(console.error);