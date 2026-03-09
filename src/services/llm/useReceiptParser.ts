import { useState } from 'react';
import { useLLM, LLAMA3_2_1B } from 'react-native-executorch'; // Hypothetical imports based on README
import { buildPrompt, LearningExample } from './prompts';

export interface ParsedReceipt
{
    merchant: string;
    amount: number;
    currency: string;
    date: string;
    category: string;
    items: string[];
}

import { ModelManager } from './ModelManager';

export const useReceiptParser = () =>
{
    const llm = useLLM({
        modelSource: ModelManager.MODEL_PATH,
        // tokenizer: ... setup
    });

    const [isParsing, setIsParsing] = useState(false);

    const parseReceipt = async (ocrText: string, examples: LearningExample[] = []): Promise<ParsedReceipt> =>
    {
        if (!llm.isReady)
        {
            throw new Error('Model is not ready');
        }

        setIsParsing(true);
        try
        {
            const prompt = buildPrompt(ocrText, examples);

            // Correct API usage for react-native-executorch v0.6+
            await llm.generate([{ role: 'user', content: prompt }]);
            const response = llm.response;

            if (!response) throw new Error('No response from LLM');

            // Attempt to find JSON in response
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (!jsonMatch)
            {
                throw new Error('No JSON found in LLM response');
            }

            const parsed = JSON.parse(jsonMatch[0]) as ParsedReceipt;
            return parsed;
        } catch (e)
        {
            console.error('LLM Parse Error:', e);
            throw e;
        } finally
        {
            setIsParsing(false);
        }
    };

    return {
        parseReceipt,
        isParsing,
        isReady: llm.isReady,
        model: llm,
    };
};
