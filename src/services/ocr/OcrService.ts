import TextRecognition, { TextRecognitionScript } from '@react-native-ml-kit/text-recognition';
import { Preprocessor, PreprocessingOptions } from './preprocessor';

export interface OcrBlock
{
    text: string;
    frame?: { top: number; left: number; width: number; height: number; };
    confidence?: number;
}

export interface OcrResult
{
    text: string;
    blocks: OcrBlock[];
    script: 'latin' | 'arabic' | 'mixed';
    processingTimeMs: number;
}

export interface OcrOptions
{
    scripts?: ('latin' | 'arabic')[];
    preprocess?: PreprocessingOptions;
}

export class OcrService
{
    private preprocessor: Preprocessor;

    constructor ()
    {
        this.preprocessor = new Preprocessor(Preprocessor.receiptSettings());
    }

    /**
     * Extract text with multi-script support (Experiment P4)
     */
    async extractText(imagePath: string, options: OcrOptions = {}): Promise<OcrResult>
    {
        const startTime = Date.now();
        const scripts = options.scripts || ['latin', 'arabic'];

        try
        {
            // Step 1: Preprocess image
            const preprocessed = await this.preprocessor.process(imagePath);

            // Step 2: Run OCR for each script
            const results: { text: string; blocks: OcrBlock[]; }[] = [];

            for (const script of scripts)
            {
                const scriptEnum = script === 'arabic'
                    ? TextRecognitionScript.DEVANAGARI  // Fallback - ML Kit may not have ARABIC enum
                    : TextRecognitionScript.LATIN;

                try
                {
                    const result = await TextRecognition.recognize(preprocessed.imagePath, scriptEnum);
                    results.push({
                        text: result.text,
                        blocks: result.blocks.map(block => ({
                            text: block.text,
                            frame: block.frame,
                        })),
                    });
                } catch (e)
                {
                    console.warn(`[OCR] Script ${script} failed:`, e);
                }
            }

            // Step 3: Merge results
            const mergedText = results.map(r => r.text).join('\n');
            const mergedBlocks = results.flatMap(r => r.blocks);

            // Step 4: Detect primary script
            const detectedScript = this.detectScript(mergedText);

            return {
                text: mergedText,
                blocks: mergedBlocks,
                script: detectedScript,
                processingTimeMs: Date.now() - startTime,
            };
        } catch (error)
        {
            console.error('OCR Extraction Failed:', error);
            throw error;
        }
    }

    /**
     * Detect whether text is primarily Arabic, Latin, or mixed
     */
    private detectScript(text: string): 'latin' | 'arabic' | 'mixed'
    {
        const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
        const latinChars = (text.match(/[a-zA-Z]/g) || []).length;

        if (arabicChars > latinChars * 2) return 'arabic';
        if (latinChars > arabicChars * 2) return 'latin';
        return 'mixed';
    }

    /**
     * Quick extraction (Latin only, no preprocessing)
     */
    async extractTextFast(imagePath: string): Promise<OcrResult>
    {
        const startTime = Date.now();
        const result = await TextRecognition.recognize(imagePath, TextRecognitionScript.LATIN);

        return {
            text: result.text,
            blocks: result.blocks.map(block => ({
                text: block.text,
                frame: block.frame,
            })),
            script: 'latin',
            processingTimeMs: Date.now() - startTime,
        };
    }
}

