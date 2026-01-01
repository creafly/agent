import { BlockSchema } from "@/application/ai/outputSchemas";
import { z } from "zod";

const OrderItemSchema = z.object({
  name: z.string(),
  quantity: z.number(),
  price: z.string(),
});

const ArticleSchema = z.object({
  title: z.string(),
  excerpt: z.string(),
  url: z.string(),
  imageUrl: z.string().optional(),
  category: z.string().optional(),
});

const WelcomeOutputSchema = z.object({
  template: z.literal("welcome"),
  subject: z.string(),
  summary: z.string().describe("Brief summary of what was created (1-2 sentences)"),
  props: z.object({
    username: z.string(),
    actionUrl: z.string(),
  }),
});

const MediaDigestOutputSchema = z.object({
  template: z.literal("media_digest"),
  subject: z.string(),
  summary: z.string().describe("Brief summary of what was created (1-2 sentences)"),
  props: z.object({
    username: z.string(),
    blocks: z.array(BlockSchema),
  }),
});

const OrderConfirmationOutputSchema = z.object({
  template: z.literal("order_confirmation"),
  subject: z.string(),
  summary: z.string().describe("Brief summary of what was created (1-2 sentences)"),
  props: z.object({
    customerName: z.string(),
    orderId: z.string(),
    orderDate: z.string(),
    items: z.array(OrderItemSchema),
    subtotal: z.string(),
    shipping: z.string(),
    total: z.string(),
    trackingUrl: z.string().optional(),
    brandName: z.string().optional(),
    primaryColor: z.string().optional(),
    logoUrl: z.string().optional(),
  }),
});

const PasswordResetOutputSchema = z.object({
  template: z.literal("password_reset"),
  subject: z.string(),
  summary: z.string().describe("Brief summary of what was created (1-2 sentences)"),
  props: z.object({
    username: z.string(),
    resetUrl: z.string(),
    expiryHours: z.number().optional(),
    brandName: z.string().optional(),
    primaryColor: z.string().optional(),
    logoUrl: z.string().optional(),
  }),
});

const NewsletterOutputSchema = z.object({
  template: z.literal("newsletter"),
  subject: z.string(),
  summary: z.string().describe("Brief summary of what was created (1-2 sentences)"),
  props: z.object({
    subscriberName: z.string().optional(),
    issueNumber: z.string().optional(),
    date: z.string(),
    articles: z.array(ArticleSchema),
    unsubscribeUrl: z.string(),
    brandName: z.string().optional(),
    primaryColor: z.string().optional(),
    logoUrl: z.string().optional(),
    tagline: z.string().optional(),
  }),
});

export const EmailGeneratorOutputSchemas = [
  WelcomeOutputSchema,
  MediaDigestOutputSchema,
  OrderConfirmationOutputSchema,
  PasswordResetOutputSchema,
  NewsletterOutputSchema,
] as const;

export const EmailGeneratorOutputSchema = z.discriminatedUnion("template", [
  WelcomeOutputSchema,
  MediaDigestOutputSchema,
  OrderConfirmationOutputSchema,
  PasswordResetOutputSchema,
  NewsletterOutputSchema,
]);

export type EmailGeneratorOutput = z.infer<typeof EmailGeneratorOutputSchema>;
