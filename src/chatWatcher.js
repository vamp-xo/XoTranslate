const EventEmitter = require('events');
const chokidar = require('chokidar');
const fs = require('fs').promises;
const path = require('path');

class ChatWatcher extends EventEmitter {
  constructor(store) {
    super();
    this.store = store;
    this.watcher = null;
    this.currentLogPath = null;
    this.lastReadPosition = 0;
    this.processedLines = new Set();
    this.isWatching = false;
  }

  async start() {
    try {
      console.log('[ChatWatcher] Starting...');
      this.emit('status', { message: 'Searching for Crossout logs...', type: 'info' });

      // Try to find the log directory
      const logPath = await this.findLogDirectory();

      if (!logPath) {
        throw new Error('Could not find Crossout logs directory. Please select it manually.');
      }

      console.log('[ChatWatcher] Found log directory:', logPath);
      this.emit('status', { message: `Found logs at: ${logPath}`, type: 'success' });

      // Find the most recent log folder
      const latestFolder = await this.findLatestLogFolder(logPath);

      if (!latestFolder) {
        throw new Error('No log folders found');
      }

      console.log('[ChatWatcher] Latest log folder:', latestFolder);
      this.currentLogPath = path.join(logPath, latestFolder, 'chat.log');
      console.log('[ChatWatcher] Watching file:', this.currentLogPath);

      // Check if chat.log exists
      try {
        await fs.access(this.currentLogPath);
        console.log('[ChatWatcher] chat.log file exists');
      } catch (error) {
        throw new Error('chat.log not found. Please write something in the in-game chat and try again.');
      }

      this.emit('status', { message: `Monitoring: ${latestFolder}/chat.log`, type: 'success' });

      // Read current file size to start from end (only read new content)
      const stats = await fs.stat(this.currentLogPath);
      this.lastReadPosition = stats.size;
      console.log('[ChatWatcher] Starting from position:', stats.size, 'bytes');

      // Start watching with polling for better reliability
      this.watcher = chokidar.watch(this.currentLogPath, {
        persistent: true,
        usePolling: true, // Enable polling for better cross-platform support
        interval: 500, // Check every 500ms
        awaitWriteFinish: {
          stabilityThreshold: 200,
          pollInterval: 100
        }
      });

      this.watcher.on('change', () => {
        console.log('[ChatWatcher] File change detected!');
        this.handleFileChange();
      });
      this.watcher.on('error', (error) => {
        console.error('[ChatWatcher] Watcher error:', error);
        this.emit('error', error);
      });

      this.isWatching = true;
      console.log('[ChatWatcher] Successfully started watching');
      this.emit('status', { message: 'Watching for new messages...', type: 'success' });

    } catch (error) {
      console.error('[ChatWatcher] Failed to start:', error);
      this.emit('error', error);
      throw error;
    }
  }

  stop() {
    if (this.watcher) {
      this.watcher.removeAllListeners();
      this.watcher.close();
      this.watcher = null;
    }
    this.isWatching = false;
    this.processedLines.clear();
    console.log('[ChatWatcher] Stopped watching');
    this.emit('status', { message: 'Stopped watching', type: 'info' });
  }

  async findLogDirectory() {
    const userProfile = process.env.USERPROFILE || process.env.HOME;

    // Check custom path first
    const customPath = this.store.get('settings.logPath');
    if (customPath) {
      try {
        await fs.access(customPath);
        return customPath;
      } catch (error) {
        // Custom path invalid, continue with auto-detection
      }
    }

    // Possible log paths
    const possiblePaths = [
      path.join(userProfile, 'OneDrive', 'Documents', 'My Games', 'Crossout', 'logs'),
      path.join(userProfile, 'OneDrive', 'Documents', 'My Games', 'Crossout', 'Logs'),
      path.join(userProfile, 'Documents', 'My Games', 'Crossout', 'logs'),
      path.join(userProfile, 'Documents', 'My Games', 'Crossout', 'Logs'),
      path.join(userProfile, 'Documents', 'My games', 'Crossout', 'Logs'),
      path.join(userProfile, 'Documents', 'My games', 'Crossout', 'logs'),
    ];

    for (const testPath of possiblePaths) {
      try {
        await fs.access(testPath);
        // Save the found path
        this.store.set('settings.logPath', testPath);
        return testPath;
      } catch (error) {
        continue;
      }
    }

    return null;
  }

  async findLatestLogFolder(logsPath) {
    try {
      const folders = await fs.readdir(logsPath);

      // Filter out non-directories and sort by name (assuming timestamp-based naming)
      const logFolders = [];
      for (const folder of folders) {
        const folderPath = path.join(logsPath, folder);
        const stat = await fs.stat(folderPath);
        if (stat.isDirectory()) {
          logFolders.push({
            name: folder,
            time: stat.mtime
          });
        }
      }

      if (logFolders.length === 0) return null;

      // Sort by modification time, most recent first
      logFolders.sort((a, b) => b.time - a.time);

      return logFolders[0].name;
    } catch (error) {
      throw new Error(`Error reading log folders: ${error.message}`);
    }
  }

  async handleFileChange() {
    try {
      console.log('[ChatWatcher] File changed, reading new content...');
      const content = await fs.readFile(this.currentLogPath, 'utf8');
      const newContent = content.slice(this.lastReadPosition);
      this.lastReadPosition = content.length;

      if (!newContent.trim()) {
        console.log('[ChatWatcher] No new content');
        return;
      }

      const lines = newContent.split(/\r?\n/).filter(line => line.trim());
      console.log(`[ChatWatcher] Found ${lines.length} new lines`);

      for (const line of lines) {
        console.log('[ChatWatcher] Processing line:', line);
        this.processLine(line);
      }
    } catch (error) {
      console.error('[ChatWatcher] Error reading file:', error);
      this.emit('error', new Error(`Error reading file: ${error.message}`));
    }
  }

  processLine(line) {
    try {
      // Skip if already processed
      if (this.processedLines.has(line)) {
        console.log('[ChatWatcher] Line already processed, skipping');
        return;
      }

      // Check if line contains a message (has closing bracket)
      if (!line.includes(']')) {
        console.log('[ChatWatcher] Line does not contain ], skipping');
        return;
      }

      // Add to processed set with automatic cleanup
      this.processedLines.add(line);

      // Limit set size to prevent memory issues
      if (this.processedLines.size > 1000) {
        const firstItem = this.processedLines.values().next().value;
        this.processedLines.delete(firstItem);
      }

      // Parse the message
      const message = this.parseMessage(line);

      if (message) {
        console.log('[ChatWatcher] Emitting message:', message);
        this.emit('message', message);
      } else {
        console.log('[ChatWatcher] Failed to parse message from line');
      }
    } catch (error) {
      console.error('[ChatWatcher] Error processing line:', error);
    }
  }

  parseMessage(line) {
    try {
      // Log format: 21:53:31.414 | <general_pc_{CountryAcronym}>[PlayerName #12345] Message text

      // Extract timestamp (HH:MM:SS from the beginning)
      const timeMatch = line.match(/^(\d{2}:\d{2}:\d{2})/);
      if (!timeMatch) {
        console.log('[ChatWatcher] No timestamp found in line');
        return null;
      }
      const time = timeMatch[1];

      // Extract channel type
      let type = 'GENERAL';
      if (line.includes('PRIVATE From') || line.includes('PRIVATE To')) {
        type = 'PRIVATE';
      } else if (line.includes('team_')) {
        type = 'BATTLE';
      } else if (line.includes('clan_search_')) {
        type = 'SEARCH';
      } else if (line.includes('clan_')) {
        type = 'CLAN';
      } else if (line.includes('party_') || line.includes('custom_game')) {
        type = 'PARTY';
      }

      // Extract player name and message
      // Format: [PlayerName #12345] Message text
      const messageMatch = line.match(/\[([^\]]+?)\s+#(\d+)\]\s+(.+)$/);
      if (!messageMatch) {
        console.log('[ChatWatcher] Could not extract player name and message');
        return null;
      }

      const playerName = messageMatch[1].trim();
      const text = messageMatch[3].trim();

      if (!text) {
        console.log('[ChatWatcher] No text content');
        return null;
      }

      // Clean up special characters
      const cleanText = text.replace(/#\^#\^/g, '^^');

      console.log('[ChatWatcher] Successfully parsed:', { time, type, playerName, text: cleanText });

      return {
        time,
        type,
        playerName,
        text: cleanText,
        rawLine: line
      };
    } catch (error) {
      console.error('[ChatWatcher] Error parsing message:', error);
      return null;
    }
  }
}

module.exports = ChatWatcher;