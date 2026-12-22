import { useGeneration } from '../GenerationContext';
import { ArrowUpRight, Dices } from 'lucide-react';
import StyleDropdown from './StyleDropdown';
import './PromptInput.css';

const limit = 500;
const example =
	'A traditional tattoo portrait of Brad Pitt with swept-back hair, a dark jacket and green leaves.';

export default function PromptInput({ onSend }: { onSend: () => void }) {
	const { input, setInput, style, setStyle, phase } = useGeneration();
	const pending = phase !== 'idle';
	const canSend = !pending && !!input.trim();
	const drawing = phase === 'drawing';

	return (
		<>
			<form
				className="prompt-composer"
				data-drawing={drawing}
				onSubmit={(event) => {
					event.preventDefault();
					if (canSend) onSend();
				}}
			>
				{drawing && (
					<div role="status" className="prompt-progress">
						<img className="generation-drop" src="/ink-drop.svg" alt="" />
						<h2>
							Drawing your <em>design…</em>
						</h2>
						<p>You can keep browsing. We’ll let you know when it’s ready.</p>
					</div>
				)}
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
							if (!event.repeat && canSend) onSend();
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
