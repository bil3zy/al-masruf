import RNFS from 'react-native-fs';

export class ModelManager
{
  static MODEL_URL = 'https://huggingface.co/software-mansion/llama-3.2-1b-quantized.pte/resolve/main/llama-3.2-1b-quantized.pte'; // Example URL
  static MODEL_FILENAME = 'llama-3.2-1b-quantized.pte';
  static MODEL_PATH = `${RNFS.DocumentDirectoryPath}/${ModelManager.MODEL_FILENAME}`;

  static async isModelDownloaded(): Promise<boolean>
  {
    return await RNFS.exists(this.MODEL_PATH);
  }

  static async downloadModel(onProgress?: (progress: number) => void): Promise<string>
  {
    const exists = await this.isModelDownloaded();
    if (exists) return this.MODEL_PATH;

    const download = RNFS.downloadFile({
      fromUrl: this.MODEL_URL,
      toFile: this.MODEL_PATH,
      progress: res =>
      {
        if (onProgress)
        {
          onProgress(res.bytesWritten / res.contentLength);
        }
      },
    });

    const result = await download.promise;
    if (result.statusCode === 200)
    {
      return this.MODEL_PATH;
    } else
    {
      throw new Error('Failed to download model');
    }
  }
};
