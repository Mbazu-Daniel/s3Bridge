import { S3ClientConfig } from "@aws-sdk/client-s3";
import { IStorageConfig } from "../interfaces";
import { AbstractStorageDriver } from "./abstract-storage.driver";

export class DigitalOceanSpacesDriver extends AbstractStorageDriver {
  private readonly region: string;
  private readonly cdnEndpoint?: string;

  constructor(config: IStorageConfig) {
    const { bucketName, region = "nyc3", cdnEndpoint, accessKeyId, secretAccessKey } = config;

    if (!bucketName) {
      throw new Error("DO Spaces bucket name must be provided");
    }

    const spacesConfig: S3ClientConfig = {
      endpoint: `https://${region}.digitaloceanspaces.com`,
      region: region,
      credentials: {
        accessKeyId: accessKeyId!,
        secretAccessKey: secretAccessKey!,
      },
    };

    super(spacesConfig, bucketName);
    this.region = region;
    this.cdnEndpoint = cdnEndpoint;
  }

  getDriverName(): string {
    return "DigitalOcean Spaces";
  }

  getPublicUrl(key: string): string {
    if (this.cdnEndpoint) {
      return `${this.cdnEndpoint}/${key}`;
    }
    return `https://${this.bucketName}.${this.region}.digitaloceanspaces.com/${key}`;
  }

  getBucketUrl(): string {
    if (this.cdnEndpoint) {
      return this.cdnEndpoint;
    }
    return `https://${this.bucketName}.${this.region}.digitaloceanspaces.com`;
  }
}
