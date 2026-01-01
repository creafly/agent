export interface ContentFilterConfig {
  bannedKeywords?: string[];
  rejectionMessage?: string;
  logBlocked?: boolean;
  customFilter?: (content: string) => boolean;
}
