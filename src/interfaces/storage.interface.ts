import { Readable } from "stream";

export interface IUploadOptions {
  acl?: "private" | "public-read";
  contentType?: string;
  contentEncoding?: string;
  expiresIn?: number;
}

export interface IStorageDriver {
  upload(key: string, data: Buffer, options: IUploadOptions): Promise<void>;
  uploadFromStream(stream: Readable, key: string, options: IUploadOptions): Promise<void>;
  getUploadUrl(key: string, options: IUploadOptions): Promise<string>;
  getObjectReadStream(key: string): Promise<Readable>;
  delete(key: string): Promise<any>;
  getSignedUrl(key: string, ttl?: number): Promise<string>;
  getPublicUrl(key: string): string;
  getDriverName(): string;
  getBucketUrl(): string;
  downloadFile(key: string, localPath: string): Promise<void>;
}

export enum StorageProviderType {
  S3 = "s3",
  R2 = "r2",
  DO = "do",
}

export interface IStorageMethodOptions {
  provider?: StorageProviderType;
}

export interface IStorageConfig {
  provider: StorageProviderType;
  bucketName: string;
  region?: string;
  accessKeyId: string;
  secretAccessKey: string;
  endpoint?: string;
  accountId?: string;
  publicId?: string;
  customDomain?: string;
  cdnEndpoint?: string;
}
