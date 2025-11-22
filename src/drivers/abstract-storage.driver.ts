import {
  DeleteObjectCommand,
  GetObjectCommand,
  GetObjectCommandOutput,
  ObjectCannedACL,
  PutObjectCommand,
  S3Client,
  S3ClientConfig,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createWriteStream } from "fs";
import { pipeline, Readable } from "stream";
import { IStorageDriver, IUploadOptions } from "../interfaces";

export abstract class AbstractStorageDriver implements IStorageDriver {
  protected readonly client: S3Client;
  protected readonly bucketName: string;

  constructor(clientConfig: S3ClientConfig, bucketName: string) {
    if (!bucketName) {
      throw new Error("Bucket name must be provided");
    }
    this.bucketName = bucketName;
    this.client = new S3Client(clientConfig);
  }

  async upload(key: string, data: Buffer, options: IUploadOptions): Promise<void> {
    const command = new PutObjectCommand({
      ...this.defaultUploadParams(key, options),
      Body: data,
    });
    await this.client.send(command).catch((error: Error) => {
      throw new Error(`[${this.getDriverName()}] Failed to upload file: ${error.message}`);
    });
  }

  async uploadFromStream(stream: Readable, key: string, options: IUploadOptions): Promise<void> {
    try {
      if (stream.destroyed || stream.readableEnded) {
        throw new Error("Stream is not readable or has been destroyed");
      }

      const chunks: Buffer[] = [];

      for await (const chunk of stream) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }

      const buffer = Buffer.concat(chunks);

      const command = new PutObjectCommand({
        ...this.defaultUploadParams(key, options),
        Body: buffer,
        ContentLength: buffer.length,
      });

      await this.client.send(command);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`[${this.getDriverName()}] Failed to upload file from stream: ${message}`);
    }
  }

  async getUploadUrl(key: string, options: IUploadOptions): Promise<string> {
    const command = new PutObjectCommand(this.defaultUploadParams(key, options));
    return getSignedUrl(this.client, command, {
      expiresIn: options.expiresIn || 3600,
    });
  }

  async getObjectReadStream(key: string): Promise<Readable> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const response: GetObjectCommandOutput = await this.client.send(command);

      if (!response.Body) {
        throw new Error(`Object not found or empty: ${key}`);
      }

      return response.Body as Readable;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`[${this.getDriverName()}] Failed to get object stream for ${key}: ${message}`);
    }
  }

  async delete(key: string): Promise<any> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });
    return this.client.send(command);
  }

  async getSignedUrl(key: string, ttl?: number): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });
    return getSignedUrl(this.client, command, {
      expiresIn: ttl || 3600,
    });
  }

  async downloadFile(key: string, localPath: string): Promise<void> {
    try {
      const stream = await this.getObjectReadStream(key);
      const writeStream = createWriteStream(localPath);
      await pipeline(stream, writeStream);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`[${this.getDriverName()}] Failed to download file ${key}: ${message}`);
    }
  }

  abstract getPublicUrl(key: string): string;
  abstract getBucketUrl(): string;
  abstract getDriverName(): string;

  private defaultUploadParams(key: string, options: IUploadOptions) {
    return {
      Bucket: this.bucketName,
      Key: key,
      ContentType: options.contentType || "application/octet-stream",
      ContentEncoding: options.contentEncoding,
      ACL: options.acl ?? ("public-read" as ObjectCannedACL),
    };
  }
}
