const translate = require('@iamtraction/google-translate');

class TranslationService {
  constructor(targetLanguage = 'en') {
    this.targetLanguage = targetLanguage;
    this.cache = new Map();
    this.maxCacheSize = 500;
    console.log('[TranslationService] Initialized with target language:', targetLanguage);
  }

  setLanguage(language) {
    this.targetLanguage = language;
    console.log('[TranslationService] Language changed to:', language);
    // Clear cache when language changes
    this.cache.clear();
  }

  async translate(text) {
    if (!text || text.trim() === '') {
      return text;
    }

    // Check cache first
    const cacheKey = `${text}_${this.targetLanguage}`;
    if (this.cache.has(cacheKey)) {
      console.log('[TranslationService] Cache hit');
      return this.cache.get(cacheKey);
    }

    try {
      console.log('[TranslationService] Translating to', this.targetLanguage, ':', text.substring(0, 50));

      // Translate using @iamtraction/google-translate
      const result = await translate(text, { to: this.targetLanguage });
      const translatedText = result.text;

      console.log('[TranslationService] Translation result:', translatedText.substring(0, 50));

      // Add to cache
      this.cache.set(cacheKey, translatedText);

      // Limit cache size
      if (this.cache.size > this.maxCacheSize) {
        const firstKey = this.cache.keys().next().value;
        this.cache.delete(firstKey);
      }

      return translatedText;
    } catch (error) {
      console.error('[TranslationService] Translation error:', error.message);
      // Return original text if translation fails
      return text;
    }
  }

  async translateBatch(texts) {
    const promises = texts.map(text => this.translate(text));
    return Promise.all(promises);
  }

  clearCache() {
    this.cache.clear();
  }

  getCacheSize() {
    return this.cache.size;
  }
}

module.exports = TranslationService;