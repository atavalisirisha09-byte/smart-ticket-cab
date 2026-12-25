const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const { createWorker } = require('tesseract.js');

/**
 * Extracts raw text from a PDF file or an image ticket using pdf-parse / Tesseract OCR.
 * @param {string} filePath Absolute path to uploaded file
 * @param {string} mimeType MIME type of the uploaded file
 * @returns {Promise<{ text: string, note: string }>}
 */
const extractTextFromFile = async (filePath, mimeType) => {
  const ext = path.extname(filePath).toLowerCase();

  // 1. PDF tickets
  if (mimeType === 'application/pdf' || ext === '.pdf') {
    const dataBuffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(dataBuffer);
    const text = (pdfData.text || '').trim();

    if (text.length < 20) {
      return {
        text,
        note: 'This PDF appears to be scanned (little embedded text found). Please fill in any missing fields manually or upload a PNG/JPG screenshot for Tesseract OCR.',
      };
    }

    return {
      text,
      note: 'Text extracted from PDF successfully.',
    };
  }

  // 2. Image tickets (JPG, PNG, WEBP)
  const worker = await createWorker('eng');
  try {
    const {
      data: { text },
    } = await worker.recognize(filePath);

    const cleaned = (text || '').trim();
    return {
      text: cleaned,
      note: cleaned
        ? 'Text extracted from image using Tesseract OCR.'
        : 'OCR could not detect clear text. Please enter the ticket details manually.',
    };
  } finally {
    await worker.terminate();
  }
};

module.exports = { extractTextFromFile };