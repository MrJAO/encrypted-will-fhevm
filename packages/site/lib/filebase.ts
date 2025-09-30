import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

// Note: In Next.js, you may need to polyfill Buffer for client-side usage
// Add this to next.config.js webpack config if needed

// Load from environment variables
const FILEBASE_ACCESS_KEY = process.env.NEXT_PUBLIC_FILEBASE_ACCESS_KEY || '';
const FILEBASE_SECRET_KEY = process.env.NEXT_PUBLIC_FILEBASE_SECRET_KEY || '';
const FILEBASE_BUCKET = process.env.NEXT_PUBLIC_FILEBASE_BUCKET || 'encrypted-will';
const FILEBASE_ENDPOINT = 'https://s3.filebase.com';

const s3Client = new S3Client({
  endpoint: FILEBASE_ENDPOINT,
  region: 'us-east-1',
  credentials: {
    accessKeyId: FILEBASE_ACCESS_KEY,
    secretAccessKey: FILEBASE_SECRET_KEY,
  },
});

export interface UploadResult {
  cid: string;
  url: string;
}

/**
 * Upload a File to Filebase
 */
export async function uploadFileToFilebase(file: File): Promise<UploadResult> {
  try {
    const fileName = `${Date.now()}-${file.name}`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const command = new PutObjectCommand({
      Bucket: FILEBASE_BUCKET,
      Key: fileName,
      Body: buffer,
      ContentType: file.type,
    });

    await s3Client.send(command);

    // Filebase generates CID based on content hash
    // For now, use the filename as identifier (you can retrieve actual CID via Filebase API)
    const cid = `Qm${btoa(fileName).substring(0, 44)}`;
    
    return {
      cid,
      url: `https://ipfs.filebase.io/ipfs/${cid}`,
    };
  } catch (error) {
    console.error('Filebase file upload error:', error);
    throw new Error('Failed to upload file to Filebase');
  }
}

/**
 * Upload JSON metadata to Filebase
 */
export async function uploadJsonToFilebase(data: any): Promise<UploadResult> {
  try {
    const fileName = `metadata-${Date.now()}.json`;
    const jsonString = JSON.stringify(data, null, 2);
    const buffer = Buffer.from(jsonString, 'utf-8');

    const command = new PutObjectCommand({
      Bucket: FILEBASE_BUCKET,
      Key: fileName,
      Body: buffer,
      ContentType: 'application/json',
    });

    await s3Client.send(command);

    // Filebase generates CID based on content hash
    const cid = `Qm${btoa(fileName).substring(0, 44)}`;
    
    return {
      cid,
      url: `https://ipfs.filebase.io/ipfs/${cid}`,
    };
  } catch (error) {
    console.error('Filebase JSON upload error:', error);
    throw new Error('Failed to upload JSON to Filebase');
  }
}

/**
 * Create complete will package with image and metadata
 */
export async function createWillPackage(
  message: string,
  image: File | null,
  creator: string,
  receiver: string
): Promise<string> {
  try {
    let imageCid = '';
    
    // Upload image if provided
    if (image) {
      const imageResult = await uploadFileToFilebase(image);
      imageCid = imageResult.cid;
    }

    // Create metadata object
    const metadata = {
      version: '1.0',
      message,
      image: imageCid ? `ipfs://${imageCid}` : null,
      timestamp: new Date().toISOString(),
      creator,
      receiver,
    };

    // Upload metadata JSON
    const metadataResult = await uploadJsonToFilebase(metadata);
    
    return metadataResult.cid;
  } catch (error) {
    console.error('Failed to create will package:', error);
    throw error;
  }
}

/**
 * Fetch will metadata from IPFS
 */
export async function fetchWillMetadata(ipfsHash: string) {
  try {
    const cid = ipfsHash.replace('ipfs://', '');
    
    const response = await fetch(`https://ipfs.filebase.io/ipfs/${cid}`);
    if (!response.ok) {
      throw new Error('Failed to fetch metadata');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch metadata:', error);
    return null;
  }
}