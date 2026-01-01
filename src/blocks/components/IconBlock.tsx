import { Img } from "@react-email/components";
import { IconBlock } from "@/blocks/types";

const BUILTIN_ICONS: Record<string, string> = {
	twitter: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/twitter.svg",
	x: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/x.svg",
	facebook: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/facebook.svg",
	instagram: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/instagram.svg",
	linkedin: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/linkedin.svg",
	youtube: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/youtube.svg",
	telegram: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/telegram.svg",
	github: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/github.svg",
	tiktok: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/tiktok.svg",
	discord: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/discord.svg",
	whatsapp: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/whatsapp.svg",
	pinterest: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/pinterest.svg",
	reddit: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/reddit.svg",
	snapchat: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/snapchat.svg",
	twitch: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/twitch.svg",
	spotify: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/spotify.svg",
	mail: "https://unpkg.com/lucide-static@latest/icons/mail.svg",
	phone: "https://unpkg.com/lucide-static@latest/icons/phone.svg",
	globe: "https://unpkg.com/lucide-static@latest/icons/globe.svg",
	mapPin: "https://unpkg.com/lucide-static@latest/icons/map-pin.svg",
	calendar: "https://unpkg.com/lucide-static@latest/icons/calendar.svg",
	clock: "https://unpkg.com/lucide-static@latest/icons/clock.svg",
	check: "https://unpkg.com/lucide-static@latest/icons/check.svg",
	checkCircle: "https://unpkg.com/lucide-static@latest/icons/check-circle.svg",
	alertCircle: "https://unpkg.com/lucide-static@latest/icons/alert-circle.svg",
	alertTriangle: "https://unpkg.com/lucide-static@latest/icons/alert-triangle.svg",
	info: "https://unpkg.com/lucide-static@latest/icons/info.svg",
	star: "https://unpkg.com/lucide-static@latest/icons/star.svg",
	heart: "https://unpkg.com/lucide-static@latest/icons/heart.svg",
	thumbsUp: "https://unpkg.com/lucide-static@latest/icons/thumbs-up.svg",
	arrowRight: "https://unpkg.com/lucide-static@latest/icons/arrow-right.svg",
	arrowLeft: "https://unpkg.com/lucide-static@latest/icons/arrow-left.svg",
	externalLink: "https://unpkg.com/lucide-static@latest/icons/external-link.svg",
	download: "https://unpkg.com/lucide-static@latest/icons/download.svg",
	share: "https://unpkg.com/lucide-static@latest/icons/share.svg",
	copy: "https://unpkg.com/lucide-static@latest/icons/copy.svg",
	gift: "https://unpkg.com/lucide-static@latest/icons/gift.svg",
	shoppingCart: "https://unpkg.com/lucide-static@latest/icons/shopping-cart.svg",
	package: "https://unpkg.com/lucide-static@latest/icons/package.svg",
	truck: "https://unpkg.com/lucide-static@latest/icons/truck.svg",
	creditCard: "https://unpkg.com/lucide-static@latest/icons/credit-card.svg",
	lock: "https://unpkg.com/lucide-static@latest/icons/lock.svg",
	unlock: "https://unpkg.com/lucide-static@latest/icons/unlock.svg",
	user: "https://unpkg.com/lucide-static@latest/icons/user.svg",
	users: "https://unpkg.com/lucide-static@latest/icons/users.svg",
	settings: "https://unpkg.com/lucide-static@latest/icons/settings.svg",
	bell: "https://unpkg.com/lucide-static@latest/icons/bell.svg",
	bookmark: "https://unpkg.com/lucide-static@latest/icons/bookmark.svg",
	file: "https://unpkg.com/lucide-static@latest/icons/file.svg",
	folder: "https://unpkg.com/lucide-static@latest/icons/folder.svg",
	image: "https://unpkg.com/lucide-static@latest/icons/image.svg",
	video: "https://unpkg.com/lucide-static@latest/icons/video.svg",
	play: "https://unpkg.com/lucide-static@latest/icons/play.svg",
	pause: "https://unpkg.com/lucide-static@latest/icons/pause.svg",
	zap: "https://unpkg.com/lucide-static@latest/icons/zap.svg",
	flame: "https://unpkg.com/lucide-static@latest/icons/flame.svg",
	sparkles: "https://unpkg.com/lucide-static@latest/icons/sparkles.svg",
	trophy: "https://unpkg.com/lucide-static@latest/icons/trophy.svg",
	target: "https://unpkg.com/lucide-static@latest/icons/target.svg",
	rocket: "https://unpkg.com/lucide-static@latest/icons/rocket.svg",
};

export const AVAILABLE_ICONS = Object.keys(BUILTIN_ICONS);

/**
 * IconBlock - примитив для отображения иконок.
 *
 * Использование:
 * 1. Встроенная иконка: { type: "icon", name: "twitter" }
 * 2. Кастомная иконка: { type: "icon", url: "https://example.com/icon.svg" }
 * 3. С размером и цветом: { type: "icon", name: "mail", style: { size: 32, color: "#000" } }
 */
export function IconBlockComponent({ name, url, alt, style }: IconBlock) {
	const iconUrl = url ?? (name ? BUILTIN_ICONS[name] : undefined);

	if (!iconUrl) {
		return null;
	}

	const size = style?.size ?? 24;

	return (
		<Img
			src={iconUrl}
			alt={alt ?? name ?? "icon"}
			width={size}
			height={size}
			style={{
				display: "inline-block",
				verticalAlign: "middle",
				margin: style?.margin
					? typeof style.margin === "number"
						? `${style.margin}px`
						: style.margin
					: undefined,
				opacity: style?.opacity ?? 1,
			}}
		/>
	);
}
