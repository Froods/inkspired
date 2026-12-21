export function Wordmark({ compact = false }: { compact?: boolean }) {
	return (
		<span
			className={`font-wordmark font-normal leading-[normal] tracking-normal text-ink whitespace-nowrap ${
				compact ? 'text-[27px]' : 'text-[32px] max-[720px]:text-[27px]'
			}`}
		>
			Inkspired
		</span>
	);
}
