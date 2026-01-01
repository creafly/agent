export { VerificationEmail, type VerificationEmailProps } from "./verification";
export { InternalPasswordResetEmail, type InternalPasswordResetEmailProps } from "./password-reset";
export { InternalWelcomeEmail, type InternalWelcomeEmailProps } from "./welcome";

export const internalTemplates = {
	verification: async () => (await import("./verification")).VerificationEmail,
	internal_password_reset: async () =>
		(await import("./password-reset")).InternalPasswordResetEmail,
	internal_welcome: async () => (await import("./welcome")).InternalWelcomeEmail,
} as const;

export type InternalTemplateName = keyof typeof internalTemplates;

export const internalTemplateSubjects = {
	verification: {
		en: "Verify your email",
		ru: "Подтвердите email",
	},
	internal_password_reset: {
		en: "Reset your password",
		ru: "Сброс пароля",
	},
	internal_welcome: {
		en: "Welcome to Creafly!",
		ru: "Добро пожаловать в Creafly!",
	},
} as const;
