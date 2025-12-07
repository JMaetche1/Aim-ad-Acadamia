import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import fs from 'fs';
import path from 'path';

export interface ExtractedText {
  text: string;
  pageCount?: number;
}

export async function extractTextFromFile(filePath: string, mimeType: string): Promise<ExtractedText> {
  try {
    if (mimeType === 'application/pdf') {
      return await extractFromPDF(filePath);
    } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || 
               mimeType === 'application/msword') {
      return await extractFromWord(filePath);
    } else if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
      return await extractFromText(filePath);
    } else {
      // Unsupported type
      return { text: '' };
    }
  } catch (error) {
    console.error('Text extraction error:', error);
    return { text: '' };
  }
}

async function extractFromPDF(filePath: string): Promise<ExtractedText> {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdfParse(dataBuffer);
  
  return {
    text: data.text,
    pageCount: data.numpages
  };
}

async function extractFromWord(filePath: string): Promise<ExtractedText> {
  const result = await mammoth.extractRawText({ path: filePath });
  
  return {
    text: result.value
  };
}

async function extractFromText(filePath: string): Promise<ExtractedText> {
  const text = fs.readFileSync(filePath, 'utf-8');
  
  return {
    text
  };
}

// Split text into chunks for embedding
export function splitIntoChunks(text: string, chunkSize: number = 1000, overlap: number = 200): string[] {
  const chunks: string[] = [];
  let start = 0;
  
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    const chunk = text.slice(start, end);
    
    if (chunk.trim().length > 0) {
      chunks.push(chunk);
    }
    
    start += chunkSize - overlap;
  }
  
  return chunks;
}




