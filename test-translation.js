// Test translation service
async function testTranslation() {
  const TranslationService = require('./src/translationService');
  
  const translator = new TranslationService('en');
  
  console.log('Testing translation service...\n');
  
  const testTexts = [
    'осуждалочка',
    'люди как вам???',
    'Hello world',
    'Bonjour le monde'
  ];
  
  for (const text of testTexts) {
    console.log(`Original: ${text}`);
    try {
      const result = await translator.translate(text);
      console.log(`Translated: ${result}\n`);
    } catch (error) {
      console.error(`Error: ${error.message}\n`);
    }
  }
  
  process.exit(0);
}

testTranslation();
