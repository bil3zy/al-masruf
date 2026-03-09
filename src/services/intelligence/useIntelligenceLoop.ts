import { useState, useRef } from 'react';
import { OcrService } from '../ocr/OcrService';
import { useReceiptParser, ParsedReceipt } from '../llm/useReceiptParser';
import { Validator } from '../llm/validator';
import { DuplicateDetector } from './duplicateDetector';
import { learningService } from './LearningService';
import { ModelManager } from '../llm/ModelManager';

export const useIntelligenceLoop = () =>
{
  const { parseReceipt, isReady } = useReceiptParser();
  const ocrService = useRef(new OcrService()).current;
  const duplicateDetector = useRef(new DuplicateDetector()).current;

  const [status, setStatus] = useState<string>('idle'); // idle, ocr, parsing, validating, healing, done
  const [error, setError] = useState<string | null>(null);

  const processReceipt = async (imagePath: string) =>
  {
    setStatus('ocr');
    setError(null);
    try
    {
      // 0. Ensure model
      if (!isReady)
      {
        // In real app, we should have checked this earlier/downloaded
        throw new Error('LLM not ready');
      }

      // 1. OCR
      const ocrResult = await ocrService.extractText(imagePath);

      // 2. Learning Examples
      const examples = await learningService.getRelevantExamples(ocrResult.text);

      let parsed: ParsedReceipt | null = null;
      let attempts = 0;
      const MAX_ATTEMPTS = 3;

      // 3. Loop
      while (attempts < MAX_ATTEMPTS)
      {
        setStatus(attempts === 0 ? 'parsing' : 'healing');

        parsed = await parseReceipt(ocrResult.text, examples);

        const validation = Validator.validate(parsed, ocrResult.text);
        if (validation.isValid) break;

        // Healing: Add failed attempt as negative example/hint
        examples.push({
          input: ocrResult.text,
          output: parsed as any, // The *wrong* output, maybe irrelevant? 
          // Actually prompt wants correct output.
          // Better: Add error hint
          error: validation.errors,
          hint: `Review these errors: ${validation.errors.join(', ')}. Fix them.`
        });

        attempts++;
      }

      if (!parsed) throw new Error('Failed to parse receipt after retries');

      // 4. Duplicate Check
      setStatus('validating');
      const duplicate = await duplicateDetector.check(parsed.merchant, parsed.amount, parsed.date);
      if (duplicate)
      {
        // Handle duplicate (maybe return a flag)
        console.warn('Potential duplicate found');
      }

      setStatus('done');
      return { parsed, duplicate, ocrText: ocrResult.text };

    } catch (e: any)
    {
      setError(e.message);
      setStatus('error');
      throw e;
    }
  };

  return {
    processReceipt,
    status,
    error,
  };
};;
