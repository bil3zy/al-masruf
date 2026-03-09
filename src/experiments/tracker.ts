/**
 * Experiment Tracking System
 * Logs and compares OCR/LLM experiment results
 */

export interface ExperimentResult
{
    id: string;
    timestamp: string;
    experimentType: 'ocr' | 'prompt' | 'postprocess' | 'validation';
    experimentId: string;  // e.g., 'P4', 'E1', 'X1'
    input: {
        imagePath?: string;
        ocrText?: string;
    };
    output: {
        parsed?: object;
        ocrResult?: object;
    };
    metrics: {
        processingTimeMs: number;
        confidence?: number;
        accuracy?: number;  // If ground truth available
        errors?: string[];
    };
    config: Record<string, any>;
}

export interface ExperimentConfig
{
    id: string;
    name: string;
    description: string;
    enabled: boolean;
    parameters: Record<string, any>;
}

// Active experiments configuration
export const EXPERIMENTS: ExperimentConfig[] = [
    {
        id: 'P4',
        name: 'Arabic Script Support',
        description: 'Run OCR with both Latin and Arabic script detection',
        enabled: true,
        parameters: { scripts: ['latin', 'arabic'] }
    },
    {
        id: 'E1',
        name: 'Few-Shot Examples',
        description: 'Include hardcoded Libyan receipt examples in prompt',
        enabled: true,
        parameters: { maxExamples: 5 }
    },
    {
        id: 'X1',
        name: 'Regex Amount Fallback',
        description: 'Use regex to extract amounts when LLM fails',
        enabled: true,
        parameters: {}
    },
    {
        id: 'X2',
        name: 'Regex Date Fallback',
        description: 'Use regex to extract dates when LLM fails',
        enabled: true,
        parameters: {}
    },
    {
        id: 'V1',
        name: 'Confidence Scoring',
        description: 'Calculate confidence score based on validation',
        enabled: true,
        parameters: {}
    },
    {
        id: 'V2',
        name: 'Cross-Field Validation',
        description: 'Validate logical consistency across fields',
        enabled: true,
        parameters: {}
    }
];

class ExperimentTracker
{
    private results: ExperimentResult[] = [];

    /**
     * Log an experiment result
     */
    log(result: Omit<ExperimentResult, 'id' | 'timestamp'>): void
    {
        const entry: ExperimentResult = {
            id: this.generateId(),
            timestamp: new Date().toISOString(),
            ...result,
        };

        this.results.push(entry);
        console.log(`[Experiment ${result.experimentId}] ${result.metrics.processingTimeMs}ms, confidence: ${result.metrics.confidence ?? 'N/A'}`);
    }

    /**
     * Get all results for an experiment type
     */
    getResults(experimentId?: string): ExperimentResult[]
    {
        if (experimentId)
        {
            return this.results.filter(r => r.experimentId === experimentId);
        }
        return this.results;
    }

    /**
     * Calculate average metrics for an experiment
     */
    getAverageMetrics(experimentId: string): { avgTime: number; avgConfidence: number; count: number; }
    {
        const results = this.getResults(experimentId);
        if (results.length === 0) return { avgTime: 0, avgConfidence: 0, count: 0 };

        const avgTime = results.reduce((sum, r) => sum + r.metrics.processingTimeMs, 0) / results.length;
        const withConfidence = results.filter(r => r.metrics.confidence !== undefined);
        const avgConfidence = withConfidence.length > 0
            ? withConfidence.reduce((sum, r) => sum + (r.metrics.confidence ?? 0), 0) / withConfidence.length
            : 0;

        return { avgTime, avgConfidence, count: results.length };
    }

    /**
     * Export results as JSON
     */
    export(): string
    {
        return JSON.stringify({
            exportedAt: new Date().toISOString(),
            experiments: EXPERIMENTS,
            results: this.results,
        }, null, 2);
    }

    /**
     * Clear all results
     */
    clear(): void
    {
        this.results = [];
    }

    private generateId(): string
    {
        return `exp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
}

// Singleton instance
export const experimentTracker = new ExperimentTracker();
