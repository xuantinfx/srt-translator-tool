const axios = require('axios');
const fs = require('fs');
const path = require('path');

// --- Reusing Translation Logic from translate.cjs ---

const findHtmlBlocks = (htmlString) => {
  const regex = /<(\w+)([^>]*)>(.*?)<\/\1>/gs;
  return htmlString.match(regex) || [];
};

const findCurlyBracesVariables = (str) => {
  return str.match(/{([^}]+)}/g);
};

const findDoubleQuotesVariables = (str) => {
  return str.match(/"([^"]+)"/g);
};

const findPatterns = (str) => {
  const curlyBracesVariables = findCurlyBracesVariables(str);
  const doubleQuotesVariables = findDoubleQuotesVariables(str);
  return (curlyBracesVariables || []).concat(doubleQuotesVariables || []);
};

const translateText = async (text, srcLang, targetLang) => {
  if (!text || typeof text !== 'string' || text.trim() === '') return text;
  
  const patterns = findPatterns(text);
  const uniqueKeys = patterns.map((pattern, index) => `{{${index}}}`);
  let uniqueText = text;
  patterns.forEach((pattern, index) => {
    uniqueText = uniqueText.replace(pattern, uniqueKeys[index]);
  });

  const encodedText = encodeURIComponent(uniqueText);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${srcLang}&tl=${targetLang}&dt=t&dt=bd&dj=1&q=${encodedText}`;

  const config = {
    method: 'get',
    url,
    headers: {
      'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/117.0.0.0 Safari/537.36',
    },
  };

  try {
    const res = await axios.request(config);
    let translatedText = res.data?.sentences?.map((sentence) => sentence.trans)?.join('') || '';
    
    if (!translatedText) return text;

    uniqueKeys.forEach((key, index) => {
      translatedText = translatedText.replace(key, patterns[index]);
    });

    return translatedText.replace(/%20/g, ' ');
  } catch (error) {
    console.error(`Translation error for text: "${text}"`, error.message);
    return text; // Return original if error
  }
};

// --- SRT Processing Logic ---

function parseSRT(content) {
  const blocks = content.trim().split(/\r?\n\r?\n/);
  return blocks.map(block => {
    const lines = block.split(/\r?\n/);
    if (lines.length < 3) return null;
    
    const index = lines[0];
    const timestamp = lines[1];
    const textLines = lines.slice(2);
    
    return {
      index,
      timestamp,
      textLines
    };
  }).filter(b => b !== null);
}

function stringifySRT(subtitles) {
  return subtitles.map(sub => {
    return `${sub.index}\n${sub.timestamp}\n${sub.textLines.join('\n')}`;
  }).join('\n\n') + '\n\n';
}

async function processTranslations() {
  const args = process.argv.slice(2);
  const inputFile = args[0];
  const isTest = args.includes('--test');
  
  if (!inputFile) {
    console.error('Usage: node index.js <input-file> [--test]');
    process.exit(1);
  }

  const absolutePath = path.resolve(inputFile);
  if (!fs.existsSync(absolutePath)) {
    console.error(`File not found: ${absolutePath}`);
    process.exit(1);
  }

  const content = fs.readFileSync(absolutePath, 'utf8');
  let subtitles = parseSRT(content);
  
  if (isTest) {
    console.log('Test mode: Processing first 5 subtitles...');
    subtitles = subtitles.slice(0, 5);
  }

  const outputFileName = absolutePath.replace(/\.srt$/, '-vi.srt');
  const total = subtitles.length;
  console.log(`Starting translation of ${total} subtitles...`);

  const batchSize = 10;
  for (let i = 0; i < total; i += batchSize) {
    const batch = subtitles.slice(i, i + batchSize);
    console.log(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(total / batchSize)} (${i}-${Math.min(i + batchSize, total)}/${total})...`);
    
    await Promise.all(batch.map(async (sub) => {
      // Join lines to translate as a whole block to keep context if possible, 
      // but SRT lines are often separate thoughts. Let's translate line by line to be safe with formatting.
      const translatedLines = await Promise.all(sub.textLines.map(line => translateText(line, 'en', 'vi')));
      sub.textLines = translatedLines;
    }));

    // Save partial results to file to avoid memory issues and allow preview
    if (!isTest) {
        const currentContent = stringifySRT(subtitles.slice(0, i + batchSize));
        fs.writeFileSync(outputFileName, currentContent);
    }

    // Small delay to avoid rate limiting
    if (i + batchSize < total) {
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }

  const finalContent = stringifySRT(subtitles);
  fs.writeFileSync(outputFileName, finalContent);
  console.log(`Finished! Saved to: ${outputFileName}`);
}

processTranslations().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
