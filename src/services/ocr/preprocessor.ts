/**
 * OCR Preprocessor utilities
 * Note: React Native doesn't have native image processing, 
 * so these are preparation hooks for future native module integration
 * 
 * Experiment IDs: P1 (Contrast), P2 (Deskew), P3 (Noise)
 */

export interface PreprocessingOptions
{
    enhanceContrast?: boolean;
    deskew?: boolean;
    reduceNoise?: boolean;
    grayscale?: boolean;
}

export interface PreprocessingResult
{
    imagePath: string;
    appliedTransforms: string[];
    metadata?: {
        originalSize?: { width: number; height: number; };
        detectedRotation?: number;
    };
}

/**
 * Preprocessor class - currently a pass-through with logging
 * Future: Integrate with react-native-image-manipulator or native modules
 */
export class Preprocessor
{
    private options: PreprocessingOptions;

    constructor (options: PreprocessingOptions = {})
    {
        this.options = {
            enhanceContrast: true,
            deskew: false,  // Requires native implementation
            reduceNoise: false,  // Requires native implementation
            grayscale: true,
            ...options,
        };
    }

    /**
     * Process image before OCR
     * Currently returns original path - placeholder for future enhancements
     */
    async process(imagePath: string): Promise<PreprocessingResult>
    {
        const appliedTransforms: string[] = [];
        let processedPath = imagePath;

        // Log what would be applied
        if (this.options.enhanceContrast)
        {
            appliedTransforms.push('contrast_enhancement');
            // TODO: Integrate react-native-image-manipulator
            // processedPath = await ImageManipulator.manipulate(processedPath, [{ contrast: 1.2 }]);
        }

        if (this.options.grayscale)
        {
            appliedTransforms.push('grayscale');
            // TODO: Convert to grayscale
        }

        if (this.options.deskew)
        {
            appliedTransforms.push('deskew');
            // TODO: Detect and correct rotation
        }

        if (this.options.reduceNoise)
        {
            appliedTransforms.push('noise_reduction');
            // TODO: Apply gaussian blur or median filter
        }

        console.log('[Preprocessor] Would apply:', appliedTransforms);

        return {
            imagePath: processedPath,
            appliedTransforms,
        };
    }

    /**
     * Get optimal settings for receipt images
     */
    static receiptSettings(): PreprocessingOptions
    {
        return {
            enhanceContrast: true,
            grayscale: true,
            deskew: true,
            reduceNoise: false,  // Can blur text
        };
    }
}
