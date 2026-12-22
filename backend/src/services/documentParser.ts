import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export interface ParsedDocumentResult {
  text: string;
  wordCount: number;
  pageCount?: number;
  type: string;
}

/**
 * Normaliza e limpa o texto extraído de arquivos
 */
function cleanExtractedText(rawText: string): string {
  if (!rawText) return '';
  return rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Calcula a quantidade de palavras no texto
 */
function countWords(text: string): number {
  if (!text || text.trim().length === 0) return 0;
  return text.trim().split(/\s+/).length;
}

/**
 * Extrai texto de arquivos PDF, DOCX ou TXT
 * @param filePath Caminho completo do arquivo em disco
 * @param originalName Nome original do arquivo enviado
 * @param mimeType Tipo MIME opcional
 */
export async function parseDocument(
  filePath: string,
  originalName: string,
  mimeType?: string
): Promise<ParsedDocumentResult> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Arquivo não encontrado no caminho: ${filePath}`);
  }

  const ext = path.extname(originalName).toLowerCase().replace('.', '');
  let extractedText = '';
  let pageCount: number | undefined = undefined;

  try {
    if (ext === 'pdf' || mimeType === 'application/pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      extractedText = cleanExtractedText(pdfData.text);
      pageCount = pdfData.numpages;
    } else if (
      ext === 'docx' ||
      ext === 'doc' ||
      mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      const docxResult = await mammoth.extractRawText({ path: filePath });
      extractedText = cleanExtractedText(docxResult.value);
      // Mammoth não retorna páginas diretamente, calcula aproximação por palavras/linhas
      const estimatedPages = Math.max(1, Math.ceil(countWords(extractedText) / 450));
      pageCount = estimatedPages;
    } else if (ext === 'txt' || ext === 'md' || mimeType === 'text/plain') {
      const rawContent = fs.readFileSync(filePath, 'utf-8');
      extractedText = cleanExtractedText(rawContent);
      pageCount = Math.max(1, Math.ceil(countWords(extractedText) / 500));
    } else {
      // Tenta leitura em texto puro como fallback
      const rawContent = fs.readFileSync(filePath, 'utf-8');
      extractedText = cleanExtractedText(rawContent);
      pageCount = 1;
    }

    if (!extractedText || extractedText.length === 0) {
      throw new Error(`O arquivo "${originalName}" não contém texto legível ou está vazio.`);
    }

    return {
      text: extractedText,
      wordCount: countWords(extractedText),
      pageCount,
      type: ext || 'txt',
    };
  } catch (error: any) {
    console.error(`Erro ao analisar arquivo ${originalName}:`, error);
    throw new Error(`Falha ao extrair texto de "${originalName}": ${error?.message || 'Formato inválido ou corrompido'}`);
  }
}
