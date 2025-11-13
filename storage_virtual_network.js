const { StorageVirtualNode } = require('./storage_virtual_node');

class StorageVirtualNetwork {
    constructor() {
        this.nodes = new Map();
        this.networkTopology = new Map();
        console.log('🌐 Storage Virtual Network initialized');
    }

    // Add a node to the network
    addNode(nodeId, cpuCapacity, memoryCapacity, storageCapacity, bandwidth) {
        if (this.nodes.has(nodeId)) {
            throw new Error(`Node ${nodeId} already exists in the network`);
        }

        const node = new StorageVirtualNode(
            nodeId,
            cpuCapacity,
            memoryCapacity,
            storageCapacity,
            bandwidth
        );

        this.nodes.set(nodeId, node);
        this.networkTopology.set(nodeId, new Set());
        
        console.log(`✅ Node ${nodeId} added to network`);
        return node;
    }

    // Remove a node from the network
    removeNode(nodeId) {
        if (!this.nodes.has(nodeId)) {
            throw new Error(`Node ${nodeId} not found in network`);
        }

        // Remove all connections to this node
        for (const [sourceNode, connections] of this.networkTopology) {
            connections.delete(nodeId);
        }

        // Remove the node
        this.nodes.delete(nodeId);
        this.networkTopology.delete(nodeId);
        
        console.log(`🗑️ Node ${nodeId} removed from network`);
        return true;
    }

    // Connect two nodes
    connectNodes(node1Id, node2Id, latency = 10, bandwidth = 1000) {
        if (!this.nodes.has(node1Id) || !this.nodes.has(node2Id)) {
            throw new Error('Both nodes must exist in the network');
        }

        // Add bidirectional connection
        this.networkTopology.get(node1Id).add(node2Id);
        this.networkTopology.get(node2Id).add(node1Id);

        // Update node connections
        this.nodes.get(node1Id).addConnection(node2Id, { latency, bandwidth });
        this.nodes.get(node2Id).addConnection(node1Id, { latency, bandwidth });

        console.log(`🔗 Nodes ${node1Id} and ${node2Id} connected (latency: ${latency}ms, bandwidth: ${bandwidth}Mbps)`);
        return true;
    }

    // Disconnect two nodes
    disconnectNodes(node1Id, node2Id) {
        if (this.networkTopology.has(node1Id)) {
            this.networkTopology.get(node1Id).delete(node2Id);
        }
        if (this.networkTopology.has(node2Id)) {
            this.networkTopology.get(node2Id).delete(node1Id);
        }

        // Remove from node connections
        this.nodes.get(node1Id)?.removeConnection(node2Id);
        this.nodes.get(node2Id)?.removeConnection(node1Id);

        console.log(`🔌 Nodes ${node1Id} and ${node2Id} disconnected`);
        return true;
    }

    // Transfer file between nodes
    async transferFile(sourceNodeId, targetNodeId, fileId, fileName, fileSize) {
        const sourceNode = this.nodes.get(sourceNodeId);
        const targetNode = this.nodes.get(targetNodeId);

        if (!sourceNode || !targetNode) {
            throw new Error('Source or target node not found');
        }

        // Check if nodes are connected
        if (!this.networkTopology.get(sourceNodeId)?.has(targetNodeId)) {
            throw new Error(`Nodes ${sourceNodeId} and ${targetNodeId} are not connected`);
        }

        console.log(`\n🔄 Starting file transfer: ${sourceNodeId} → ${targetNodeId}`);
        console.log(`📄 File: ${fileName} (${(fileSize / Math.pow(1024, 2)).toFixed(2)} MB)`);

        // Initiate transfer on target node
        const transfer = targetNode.initiateFileTransfer(fileId, fileName, fileSize, sourceNodeId);
        
        if (!transfer) {
            throw new Error('Failed to initiate file transfer: insufficient storage');
        }

        // Simulate chunk-by-chunk transfer
        for (let chunkId = 0; chunkId < transfer.chunks.length; chunkId++) {
            // Simulate network delay
            await this.simulateNetworkDelay(sourceNodeId, targetNodeId);
            
            // Transfer chunk
            const progress = targetNode.transferChunk(fileId, chunkId);
            
            console.log(`📊 Transfer progress: ${progress.percentage}% (${progress.transferred}/${progress.total} chunks)`);
        }

        console.log(`✅ File transfer completed: ${fileName} from ${sourceNodeId} to ${targetNodeId}`);
        return transfer;
    }

    // Simulate network delay based on topology
    simulateNetworkDelay(sourceNodeId, targetNodeId) {
        return new Promise(resolve => {
            const latency = Math.random() * 50 + 10; // 10-60ms latency
            setTimeout(resolve, latency);
        });
    }

    // Get network status
    getNetworkStatus() {
        const nodeStatuses = {};
        let totalStorage = 0;
        let totalUsedStorage = 0;
        let totalActiveTransfers = 0;

        for (const [nodeId, node] of this.nodes) {
            const status = node.getNodeStatus();
            nodeStatuses[nodeId] = status;
            
            totalStorage += parseInt(status.storage.total_storage);
            totalUsedStorage += parseInt(status.storage.used_storage);
            totalActiveTransfers += status.active_transfers;
        }

        return {
            total_nodes: this.nodes.size,
            total_connections: this.getTotalConnections(),
            total_storage: totalStorage,
            total_used_storage: totalUsedStorage,
            storage_utilization: ((totalUsedStorage / totalStorage) * 100).toFixed(2),
            total_active_transfers: totalActiveTransfers,
            nodes: nodeStatuses
        };
    }

    // Get total connections in network
    getTotalConnections() {
        let total = 0;
        for (const connections of this.networkTopology.values()) {
            total += connections.size;
        }
        return total / 2; // Divide by 2 because connections are bidirectional
    }

    // Find optimal path between nodes (simple implementation)
    findPath(sourceNodeId, targetNodeId) {
        if (!this.nodes.has(sourceNodeId) || !this.nodes.has(targetNodeId)) {
            return null;
        }

        if (sourceNodeId === targetNodeId) {
            return [sourceNodeId];
        }

        // Simple BFS for path finding
        const queue = [[sourceNodeId]];
        const visited = new Set([sourceNodeId]);

        while (queue.length > 0) {
            const path = queue.shift();
            const currentNode = path[path.length - 1];

            if (currentNode === targetNodeId) {
                return path;
            }

            const neighbors = this.networkTopology.get(currentNode) || new Set();
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor)) {
                    visited.add(neighbor);
                    queue.push([...path, neighbor]);
                }
            }
        }

        return null; // No path found
    }

    // Get node by ID
    getNode(nodeId) {
        return this.nodes.get(nodeId);
    }

    // List all nodes
    listNodes() {
        return Array.from(this.nodes.keys());
    }
}

module.exports = { StorageVirtualNetwork };