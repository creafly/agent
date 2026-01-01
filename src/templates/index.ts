import { MediaDigestEmail } from "@/templates/media-digest";
import { WelcomeEmail } from "@/templates/welcome";
import { OrderConfirmationEmail } from "@/templates/order-confirmation";
import { PasswordResetEmail } from "@/templates/password-reset";
import { NewsletterEmail } from "@/templates/newsletter";

export const templates = {
  welcome: WelcomeEmail,
  media_digest: MediaDigestEmail,
  order_confirmation: OrderConfirmationEmail,
  password_reset: PasswordResetEmail,
  newsletter: NewsletterEmail,
} as const;

export type TemplateName = keyof typeof templates;
