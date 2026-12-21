export function Wordmark({ compact = false }: { compact?: boolean }) {
	return (
		<span
			className={`font-wordmark font-normal leading-[normal] tracking-normal text-ink whitespace-nowrap ${
				compact ? 'text-[27px]' : 'text-[32px] max-[721px]:text-[27px]'
			}`}
		>
			Inkspired
		</span>
	);
}

export function AuthBrand() {
	return (
		<h1 className="absolute top-8 w-full text-center sm:left-8 sm:w-auto">
			<a href="/" className="inline-flex items-center gap-[9px]">
				<img
					src="/ink-drop.svg"
					alt=""
					className="w-[28px] h-[39px] max-[721px]:w-[23px] max-[721px]:h-[32px]"
				/>
				<Wordmark />
			</a>
		</h1>
	);
}
