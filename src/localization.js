const fs = require('fs');
const path = require('path');

class Localization {
    constructor() {
        this.currentLocale = 'en';
        this.translations = {};
        this.availableLocales = ['en', 'ru', 'fr', 'de'];
        this.loadLocale('en');
    }

    loadLocale(locale) {
        // Validate locale
        if (!this.availableLocales.includes(locale)) {
            console.warn(`Locale ${locale} not available, falling back to English`);
            locale = 'en';
        }

        try {
            const localePath = path.join(__dirname, 'locales', `${locale}.json`);
            const content = fs.readFileSync(localePath, 'utf8');
            this.translations = JSON.parse(content);
            this.currentLocale = locale;
            console.log(`[Localization] Loaded locale: ${locale}`);
            return true;
        } catch (error) {
            console.error(`[Localization] Failed to load locale: ${locale}`, error);

            // Fallback to English if not already trying English
            if (locale !== 'en') {
                console.log('[Localization] Falling back to English');
                return this.loadLocale('en');
            }

            return false;
        }
    }

    t(key) {
        const keys = key.split('.');
        let value = this.translations;

        for (const k of keys) {
            value = value?.[k];
            if (value === undefined) {
                console.warn(`[Localization] Translation missing for key: ${key}`);
                return key; // Return the key itself as fallback
            }
        }

        return value;
    }

    setLocale(locale) {
        return this.loadLocale(locale);
    }

    getLocale() {
        return this.currentLocale;
    }

    getAvailableLocales() {
        return this.availableLocales;
    }

    getAllTranslations() {
        return this.translations;
    }
}

// Export singleton instance
module.exports = new Localization();