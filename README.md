# SRT Subtitle Translator

A lightweight Node.js tool to translate SRT subtitle files using the Google Translate API. Features batch processing, rate-limit protection, and preservation of SRT formatting (timestamps and HTML tags like `<i>`).

## Features
- **Batch Processing**: Translates 10 subtitles per request to optimize performance.
- **Format Preservation**: Keeps timestamps, index numbers, and HTML tags intact.
- **Rate Limit Friendly**: Includes delays between batches to avoid IP blocks.
- **Context Aware**: Translates line-by-line within each subtitle block.

## Prerequisites
- [Node.js](https://nodejs.org/) (v14 or higher)
- npm (installed with Node.js)

## Installation

1. Clone or download this folder.
2. Open your terminal in this folder.
3. Install dependencies:
   ```bash
   npm install
   ```

## Usage

Run the translator by providing the path to your SRT file:

```bash
node index.js "/path/to/your/subtitle.srt"
```

### Test Mode
To test with just the first 5 subtitles:
```bash
node index.js "/path/to/your/subtitle.srt" --test
```

## Output
The tool will create a new file with the `-vi` suffix (e.g., `movie-vi.srt`) in the same directory as the input file. 

*Note: The script is currently configured for Vietnamese (`vi`) output. You can edit `index.js` to change the `targetLang` in the translation call.*

## Examples
A sample SRT file and its translated version are provided in the `examples/` folder:
- `examples/example-en.srt`: Original English subtitle.
- `examples/example-vi.srt`: Translated Vietnamese subtitle.

## License
MIT
