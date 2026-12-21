import { useState } from 'react';
import { ArrowUpRight, Dices } from 'lucide-react';
import StyleDropdown, { type TattooStyle } from './StyleDropdown';
import './PromptInput.css';

const limit = 500;
const example =
	'A traditional tattoo portrait of Brad Pitt with swept-back hair, a dark jacket and green leaves.';

interface PromptInputProps {
	pending: boolean;
	onSend: (prompt: string, style: TattooStyle) => Promise<boolean>;
}

export default function PromptInput({ onSend, pending }: PromptInputProps) {
	const [input, setInput] = useState('');
	const [style, setStyle] = useState<TattooStyle>('Traditional');
	const canSend = !pending && !!input.trim();

	async function submit() {
		if (canSend && (await onSend(input, style))) setInput('');
	}

	return (
		<>
			<form
				className="prompt-composer"
				onSubmit={(event) => {
					event.preventDefault();
					void submit();
				}}
			>
				<textarea
					aria-label="Tattoo description"
					placeholder="Describe your tattoo idea…"
					maxLength={limit}
					value={input}
					readOnly={pending}
					onChange={(event) => setInput(event.target.value)}
					onKeyDown={(event) => {
						if (
							event.key === 'Enter' &&
							!event.shiftKey &&
							!event.nativeEvent.isComposing
						) {
							event.preventDefault();
							if (!event.repeat) void submit();
						}
					}}
				/>
				<div className="prompt-count">
					{input.length} / {limit}
				</div>
				<div className="prompt-actions">
					<StyleDropdown value={style} onChange={setStyle} disabled={pending} />
					<button className="prompt-generate" type="submit" disabled={!canSend}>
						Generate <ArrowUpRight size={18} />
					</button>
				</div>
			</form>
			<button
				type="button"
				className="prompt-example"
				disabled={pending}
				onClick={() => {
					setInput(example);
					setStyle('Traditional');
				}}
			>
				<Dices size={17} /> Try an example
			</button>
		</>
	);
}
