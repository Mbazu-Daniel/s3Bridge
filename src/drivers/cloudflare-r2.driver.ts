import { S3ClientConfig } from "@aws-sdk/client-s3";
import { IStorageConfig } from "../interfaces";
import { AbstractStorageDriver } from "./abstract-storage.driver";

export class CloudflareR2Driver extends AbstractStorageDriver {
  private readonly accountId: string;
  private readonly customDomain?: string;
  private readonly publicId: string;

  constructor(config: IStorageConfig) {
    const { bucketName, accountId, publicId, customDomain, accessKeyId, secretAccessKey } = config;

    if (!bucketName || !accountId) {
      throw new Error("R2 bucket name and account ID must be provided");
    }

    const r2Config: S3ClientConfig = {
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: accessKeyId!,
        secretAccessKey: secretAccessKey!,
      },
    };

    super(r2Config, bucketName);
    this.accountId = accountId;
    this.publicId = publicId || "";
    this.customDomain = customDomain;
  }

  getDriverName(): string {
    return "Cloudflare R2";
  }

  getPublicUrl(key: string): string {
    if (this.customDomain) {
      return `https://${this.customDomain}/${key}`;
    }
    return `https://pub-${this.publicId}.r2.dev/${key}`;
  }

  getBucketUrl(): string {
    if (this.customDomain) {
      return `https://${this.customDomain}`;
    }
    return `https://${this.bucketName}.${this.accountId}.r2.cloudflarestorage.com`;
  }
}
