const lines = [
	['Imagine your', 'ink.'],
	['Make it', 'permanent.'],
	['Make it', 'yours.'],
	['From thought to', 'ink.'],
	['It starts with an', 'idea.'],
	['Your story,', 'in ink.'],
	['An idea worth', 'wearing.'],
	['Leave your', 'mark.'],
	['What’s on your', 'mind?'],
	['Feeling', 'inkspired?'],
	['Another', 'tattoo?'],
	['Give thought a', 'form.'],
	['Something worth', 'keeping.'],
	['One more won’t', 'hurt.'],
	['No needles', 'yet.'],
	['Got some blank', 'space?'],
	['No regrets.', 'Hopefully.'],
];

function pickLine() {
	const key = 'inkspired.flow.tagline';
	try {
		const navigation = performance.getEntriesByType('navigation')[0] as
			| PerformanceNavigationTiming
			| undefined;
		const previous = sessionStorage.getItem(key);
		const last = lines.find((line) => line.join(' ') === previous);
		if (last && navigation?.type !== 'reload') return last;

		const choices = lines.filter((line) => line !== last);
		const next = choices[Math.floor(Math.random() * choices.length)];
		sessionStorage.setItem(key, next.join(' '));
		return next;
	} catch {
		// Storage may be disabled. Keep a stable line for this document anyway.
		return lines[Math.floor(Math.random() * lines.length)];
	}
}

// Pick once per document, including when React remounts the home route after a reload.
const [text, accent] = pickLine();

export default function Tagline() {
	return (
		<h1>
			{text} <em>{accent}</em>
		</h1>
	);
}
