import "dotenv/config";

export class BaseConfig {
  protected getOptionalString(key: string): string | undefined {
    return process.env[key];
  }

  protected getString(key: string, defaultValue?: string): string {
    const value = this.getOptionalString(key) || defaultValue;
    if (!value) {
      throw new Error(`Config error: ${key} is not defined`);
    }
    return value;
  }

  protected getNumber(key: string, defaultValue?: number): number {
    const number = Number(this.getString(key, String(defaultValue)));
    if (Number.isNaN(number)) {
      throw new Error(`Config error: ${key} must be a number`);
    }
    return number;
  }

  protected getBoolean(key: string, defaultValue: boolean): boolean {
    const value = this.getOptionalString(key);
    if (value === undefined) {
      return defaultValue;
    }
    return value.toLowerCase() === "true" || value === "1";
  }
}
