import { S3ClientConfig } from "@aws-sdk/client-s3";
import { IStorageConfig } from "../interfaces";
import { AbstractStorageDriver } from "./abstract-storage.driver";

export class AWSS3Driver extends AbstractStorageDriver {
  private readonly region: string;

  constructor(config: IStorageConfig) {
    const { bucketName, region = "us-west-2", accessKeyId, secretAccessKey } = config;

    if (!bucketName) {
      throw new Error("Bucket name must be provided");
    }

    const s3ClientConfig: S3ClientConfig = {
      region: region,
    };

    if (accessKeyId && secretAccessKey) {
      s3ClientConfig.credentials = {
        accessKeyId,
        secretAccessKey,
      };
    }

    super(s3ClientConfig, bucketName);
    this.region = region;
  }

  getDriverName(): string {
    return "AWS S3";
  }

  getPublicUrl(key: string): string {
    return `https://${this.bucketName}/${key}`;
  }

  getBucketUrl(): string {
    return `https://${this.bucketName}`;
  }
}
