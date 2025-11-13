const crypto = require('crypto');

// Helper class for File Transfer
class FileTransfer {
    constructor(fileId, fileName, totalSize, chunks, sourceNode = null) {
        this.file_id = fileId;
        this.file_name = fileName;
        this.total_size = totalSize;
        this.chunks = chunks;
        this.source_node = sourceNode;
        this.start_time = Date.now();
        this.status = 'active';
        this.transferred_chunks = new Set();
    }

    markChunkTransferred(chunkId) {
        this.transferred_chunks.add(chunkId);
    }

    getProgress() {
        return {
            transferred: this.transferred_chunks.size,
            total: this.chunks.length,
            percentage: ((this.transferred_chunks.size / this.chunks.length) * 100).toFixed(2)
        };
    }

    isComplete() {
        return this.transferred_chunks.size === this.chunks.length;
    }
}

// Helper class for File Chunk
class FileChunk {
    constructor(chunkId, size, checksum) {
        this.chunk_id = chunkId;
        this.size = size;
        this.checksum = checksum;
    }
}

// Main StorageVirtualNode Class
class StorageVirtualNode {
    constructor(nodeId, cpuCapacity, memoryCapacity, storageCapacity, bandwidth) {
        // Resource capacities with unit conversion
        this.node_id = nodeId;
        this.total_storage = storageCapacity * Math.pow(1024, 3); // GB to bytes
        this.bandwidth = bandwidth * Math.pow(10, 6); // Mbps to bits/sec
        
        // CPU and Memory
        this.cpu_capacity = cpuCapacity;
        this.memory_capacity = memoryCapacity;
        
        // Utilization tracking
        this.used_storage = 0;
        this.network_utilization = 0;
        this.cpu_utilization = 0;
        this.memory_utilization = 0;
        
        // Data structures
        this.active_transfers = new Map();
        this.stored_files = new Map();
        this.connections = new Map();
        
        console.log(`✅ Storage Node ${nodeId} created: ${storageCapacity}GB storage, ${bandwidth}Mbps bandwidth`);
    }

    // Calculate adaptive chunk size based on file size
    _calculateChunkSize(fileSize) {
        const MB = Math.pow(1024, 2);
        
        if (fileSize < 10 * MB) {        // < 10MB
            return 512 * 1024;           // 512KB
        } else if (fileSize < 100 * MB) { // < 100MB
            return 2 * MB;               // 2MB
        } else {
            return 10 * MB;              // 10MB
        }
    }

    // Generate chunks for file transfer
    _generateChunks(fileId, fileSize) {
        const chunkSize = this._calculateChunkSize(fileSize);
        const numberOfChunks = Math.ceil(fileSize / chunkSize);
        const chunks = [];

        for (let i = 0; i < numberOfChunks; i++) {
            const currentChunkSize = Math.min(chunkSize, fileSize - i * chunkSize);
            
            // Generate MD5 checksum
            const checksum = crypto
                .createHash('md5')
                .update(`${fileId}-${i}-${Date.now()}`)
                .digest('hex');

            chunks.push(new FileChunk(
                i,
                currentChunkSize,
                checksum
            ));
        }

        return chunks;
    }

    // Initiate file transfer
    initiateFileTransfer(fileId, fileName, fileSize, sourceNode = null) {
        // Check storage availability
        if (this.used_storage + fileSize > this.total_storage) {
            console.log(`❌ Insufficient storage on node ${this.node_id} for file ${fileId}`);
            return null;
        }

        // Create transfer record
        const chunks = this._generateChunks(fileId, fileSize);
        const transfer = new FileTransfer(
            fileId,
            fileName,
            fileSize,
            chunks,
            sourceNode
        );

        // Add to active transfers
        this.active_transfers.set(fileId, transfer);
        
        console.log(`📤 Transfer initiated on node ${this.node_id}: ${fileName} (${chunks.length} chunks)`);
        return transfer;
    }

    // Simulate chunk transfer
    transferChunk(fileId, chunkId) {
        const transfer = this.active_transfers.get(fileId);
        if (!transfer) {
            throw new Error(`No active transfer found for file: ${fileId}`);
        }

        if (chunkId >= transfer.chunks.length) {
            throw new Error(`Invalid chunk ID: ${chunkId}`);
        }

        // Mark chunk as transferred
        transfer.markChunkTransferred(chunkId);
        
        // Simulate network utilization
        const chunkSize = transfer.chunks[chunkId].size;
        this.network_utilization += chunkSize * 8; // Convert bytes to bits
        
        console.log(`📦 Node ${this.node_id}: Chunk ${chunkId} transferred for ${transfer.file_name}`);
        
        // Check if transfer is complete
        if (transfer.isComplete()) {
            console.log(`✅ Transfer complete for ${transfer.file_name} on node ${this.node_id}`);
            this.completeFileTransfer(fileId);
        }
        
        return transfer.getProgress();
    }

    // Complete file transfer and move to storage
    completeFileTransfer(fileId) {
        const transfer = this.active_transfers.get(fileId);
        if (!transfer) {
            throw new Error(`No active transfer found for file: ${fileId}`);
        }

        // Update storage usage
        this.used_storage += transfer.total_size;
        
        // Move to stored files
        this.stored_files.set(fileId, {
            file_name: transfer.file_name,
            size: transfer.total_size,
            chunks: transfer.chunks,
            stored_at: Date.now(),
            source_node: transfer.source_node
        });

        // Remove from active transfers
        this.active_transfers.delete(fileId);
        
        console.log(`💾 File stored on node ${this.node_id}: ${transfer.file_name} (${(transfer.total_size / Math.pow(1024, 2)).toFixed(2)} MB)`);
        
        return this.stored_files.get(fileId);
    }

    // Cancel ongoing file transfer
    cancelFileTransfer(fileId) {
        if (this.active_transfers.has(fileId)) {
            const transfer = this.active_transfers.get(fileId);
            this.active_transfers.delete(fileId);
            console.log(`❌ Transfer cancelled: ${transfer.file_name} on node ${this.node_id}`);
            return true;
        }
        return false;
    }

    // Get storage utilization metrics
    getStorageMetrics() {
        return {
            total_storage: this.total_storage,
            used_storage: this.used_storage,
            available_storage: this.total_storage - this.used_storage,
            utilization_percentage: (this.used_storage / this.total_storage * 100).toFixed(2)
        };
    }

    // Get network utilization metrics
    getNetworkMetrics() {
        return {
            bandwidth: this.bandwidth,
            current_utilization: this.network_utilization,
            available_bandwidth: this.bandwidth - this.network_utilization,
            utilization_percentage: (this.network_utilization / this.bandwidth * 100).toFixed(2)
        };
    }

    // Get node status summary
    getNodeStatus() {
        const storageMetrics = this.getStorageMetrics();
        const networkMetrics = this.getNetworkMetrics();
        
        return {
            node_id: this.node_id,
            storage: storageMetrics,
            network: networkMetrics,
            active_transfers: this.active_transfers.size,
            stored_files: this.stored_files.size,
            connections: this.connections.size,
            cpu: `${this.cpu_utilization}% of ${this.cpu_capacity}vCPUs`,
            memory: `${this.memory_utilization}% of ${this.memory_capacity}GB`
        };
    }

    // Remove file from storage
    deleteFile(fileId) {
        const file = this.stored_files.get(fileId);
        if (file) {
            this.used_storage -= file.size;
            this.stored_files.delete(fileId);
            console.log(`🗑️ File deleted from node ${this.node_id}: ${file.file_name}`);
            return true;
        }
        return false;
    }

    // Add connection to another node
    addConnection(nodeId, connectionInfo) {
        this.connections.set(nodeId, {
            ...connectionInfo,
            connected_at: Date.now()
        });
        console.log(`🔗 Connection established from ${this.node_id} to ${nodeId}`);
    }

    // Remove connection
    removeConnection(nodeId) {
        const result = this.connections.delete(nodeId);
        if (result) {
            console.log(`🔌 Connection removed from ${this.node_id} to ${nodeId}`);
        }
        return result;
    }

    // Get all active transfers
    getActiveTransfers() {
        return Array.from(this.active_transfers.values()).map(transfer => ({
            file_id: transfer.file_id,
            file_name: transfer.file_name,
            progress: transfer.getProgress(),
            source_node: transfer.source_node
        }));
    }

    // Get all stored files
    getStoredFiles() {
        return Array.from(this.stored_files.entries()).map(([fileId, file]) => ({
            file_id: fileId,
            file_name: file.file_name,
            size: file.size,
            stored_at: new Date(file.stored_at).toISOString()
        }));
    }
}

module.exports = { StorageVirtualNode, FileTransfer, FileChunk };