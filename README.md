# XoTranslate

**Real-time chat translator for Crossout**

XoTranslate monitors your Crossout chat log and translates messages in real-time to your preferred language, making it easy to communicate with players from around the world.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Platform: Windows](https://img.shields.io/badge/Platform-Windows-blue.svg)](https://www.microsoft.com/windows)

---

## ✨ Features

- 🌍 **Real-time Translation** - Automatically translates chat messages to your language
- 🎨 **Themes** - Dark, Light, Blue, Midnight Purple, Forest Green...
- 🔍 **Channel Filters** - Show/hide messages from specific channels (General, Search, Battle, Clan, Party, Private)
- 📜 **Chat History** - Save and export chat history
- ⚙️ **Customizable** - Adjust opacity, font size, and more
- 🔒 **Safe** - No game hooks or modifications, just reads log files

---

## 🚀 Quick Start

### Download
1. Go to [Releases](../../releases)
2. Download the latest `XoTranslate.exe`
3. Run it - no installation required!

### First Use
1. Launch XoTranslate
2. Click **Settings** (⚙️)
3. Select your **Translation Language**
4. Select your **Interface Language** (English or Russian)
5. Click **Start**
6. Play Crossout and chat messages will appear automatically!

---

## 🛠️ Building from Source

### Prerequisites
- [Node.js](https://nodejs.org/) (v16 or higher)
- npm (comes with Node.js)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/xotranslate.git
cd xotranslate

# Install dependencies
npm install

# Run in development mode
npm run dev

# Build executable
npm run dist
```

The built executable will be in the `dist` folder.

---

## ⚙️ Configuration

### Translation Languages
Supports 11 languages:
- English, Russian, French, Spanish, Italian, German, Turkish, Portuguese, Japanese, Korean, Chinese

### Themes
- Dark (default)
- Light
- Blue
- Midnight Purple
- Forest Green
- Sunset Orange
- High Contrast

### Settings
- **Window Opacity:** 30-100%
- **Font Size:** Small, Medium, Large
- **Always on Top:** Keep window above game
- **Auto-scroll:** Automatically scroll to new messages
- **Show Timestamps:** Display message times
- **Show Original:** Show original text alongside translation
- **Save History:** Persist chat history between sessions

---

## 🔧 How It Works

1. **File Monitoring:** XoTranslate watches your Crossout log file (`Documents/My Games/Crossout/logs/[session]/chat.log`)
2. **Message Parsing:** New messages are parsed and categorized by channel
3. **Translation:** Messages are sent to Google Translate API
4. **Display:** Translated messages appear in the XoTranslate window in real-time

**Important:** XoTranslate does NOT modify your game files or use any hooks. It only reads the chat log that Crossout creates.

---

## 🌐 Translation

XoTranslate uses Google Translate for message translation. Translation quality depends on the source and target languages.

---

## ❓ FAQ

### Does XoTranslate modify my game?
No. XoTranslate only reads log files created by Crossout. It never modifies game files or injects code.

### Will I get banned for using this?
No. XoTranslate doesn't interact with the game process at all. It simply read the chat.log file which can usually be found at /documents/my games/crossout/logs/.

### Why isn't it detecting my chat?
Make sure:
1. Crossout is installed in the default location
2. You've written at least one message in-game (creates the chat.log file)
3. Try manually selecting the log path in Settings

### Is my chat data saved?
Chat history is saved locally on your computer if "Save Chat History" is enabled in settings. Nothing is sent to external servers except for translation.

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- Built with [Electron](https://www.electronjs.org/)
- Translation powered by [@iamtraction/google-translate](https://github.com/iamtraction/google-translate)

---

## 📞 Support

- **Discord:** [Join our Discord](https://discord.gg/mGqZPDPkYR)
- **Updates:** Watch this repository for updates

---


## ⚠️ Disclaimer

XoTranslate is a third-party tool not affiliated with, endorsed by, or connected to Gaijin Entertainment or Crossout. Use at your own discretion.

Translation quality depends on the Google Translate service and may not always be accurate.

---

## 🌟 Star History

If you find XoTranslate useful, please consider giving it a star! ⭐

---

**Made with ❤️ by V A M P**

*For the Crossout community*
