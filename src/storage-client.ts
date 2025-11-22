import { AWSS3Driver, CloudflareR2Driver, DigitalOceanSpacesDriver } from "./drivers";
import { IStorageConfig, IStorageDriver, IStorageMethodOptions, IUploadOptions, StorageProviderType } from "./interfaces";

export class StorageClient {
  private driver: IStorageDriver;
  private driverCache: Map<StorageProviderType, IStorageDriver> = new Map();
  private readonly defaultProvider: StorageProviderType;
  private readonly configs: Map<StorageProviderType, IStorageConfig> = new Map();

  constructor(config: IStorageConfig | IStorageConfig[]) {
    const configArray = Array.isArray(config) ? config : [config];

    if (configArray.length === 0) {
      throw new Error("At least one storage configuration must be provided");
    }

    configArray.forEach(cfg => {
      this.configs.set(cfg.provider, cfg);
    });

    this.defaultProvider = configArray[0].provider;
    this.driver = this.createDriver(this.defaultProvider);
  }

  private createDriver(provider: StorageProviderType): IStorageDriver {
    if (this.driverCache.has(provider)) {
      return this.driverCache.get(provider)!;
    }

    const config = this.configs.get(provider);
    if (!config) {
      throw new Error(`No configuration found for provider: ${provider}`);
    }

    let driver: IStorageDriver;

    switch (provider) {
      case StorageProviderType.S3:
        driver = new AWSS3Driver(config);
        break;
      case StorageProviderType.R2:
        driver = new CloudflareR2Driver(config);
        break;
      case StorageProviderType.DO:
        driver = new DigitalOceanSpacesDriver(config);
        break;
      default:
        throw new Error(`Unsupported storage provider: ${provider}`);
    }

    this.driverCache.set(provider, driver);
    return driver;
  }

  private getDriverForProvider(provider: StorageProviderType): IStorageDriver {
    return this.driverCache.has(provider) ? this.driverCache.get(provider)! : this.createDriver(provider);
  }

  getDriver(provider?: StorageProviderType): IStorageDriver {
    const targetProvider = provider ?? this.defaultProvider;
    return this.getDriverForProvider(targetProvider);
  }

  async upload(key: string, data: Buffer, uploadOptions: IUploadOptions, storageOptions?: IStorageMethodOptions) {
    const provider = storageOptions?.provider ?? this.defaultProvider;
    return this.getDriverForProvider(provider).upload(key, data, uploadOptions);
  }

  async uploadFromStream(
    stream: Parameters<IStorageDriver["uploadFromStream"]>[0],
    key: string,
    uploadOptions: Parameters<IStorageDriver["uploadFromStream"]>[2],
    storageOptions?: IStorageMethodOptions,
  ) {
    const provider = storageOptions?.provider ?? this.defaultProvider;
    return this.getDriverForProvider(provider).uploadFromStream(stream, key, uploadOptions);
  }

  async getUploadUrl(
    key: string,
    uploadOptions: Parameters<IStorageDriver["getUploadUrl"]>[1],
    storageOptions?: IStorageMethodOptions,
  ) {
    const provider = storageOptions?.provider ?? this.defaultProvider;
    return this.getDriverForProvider(provider).getUploadUrl(key, uploadOptions);
  }

  async getObjectReadStream(key: string, storageOptions?: IStorageMethodOptions) {
    const provider = storageOptions?.provider ?? this.defaultProvider;
    return this.getDriverForProvider(provider).getObjectReadStream(key);
  }

  async delete(key: string, storageOptions?: IStorageMethodOptions) {
    const provider = storageOptions?.provider ?? this.defaultProvider;
    return this.getDriverForProvider(provider).delete(key);
  }

  async getSignedUrl(key: string, ttl?: number, storageOptions?: IStorageMethodOptions) {
    const provider = storageOptions?.provider ?? this.defaultProvider;
    return this.getDriverForProvider(provider).getSignedUrl(key, ttl);
  }

  async downloadFile(key: string, localPath: string, storageOptions?: IStorageMethodOptions) {
    const provider = storageOptions?.provider ?? this.defaultProvider;
    return this.getDriverForProvider(provider).downloadFile(key, localPath);
  }

  getPublicUrl(key: string, storageOptions?: IStorageMethodOptions) {
    const provider = storageOptions?.provider ?? this.defaultProvider;
    return this.getDriverForProvider(provider).getPublicUrl(key);
  }

  getBucketUrl(storageOptions?: IStorageMethodOptions) {
    const provider = storageOptions?.provider ?? this.defaultProvider;
    return this.getDriverForProvider(provider).getBucketUrl();
  }
}
