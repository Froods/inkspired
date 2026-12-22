import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Feather } from 'lucide-react';

const styles = ['Traditional', 'Neo-Traditional', 'Blackwork'] as const;
export type TattooStyle = (typeof styles)[number];

interface StyleDropdownProps {
	value: TattooStyle;
	onChange: (style: TattooStyle) => void;
	disabled: boolean;
}

export default function StyleDropdown({
	value,
	onChange,
	disabled,
}: StyleDropdownProps) {
	const id = useId();
	const root = useRef<HTMLDivElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const [active, setActive] = useState<number | null>(null);
	const [above, setAbove] = useState(false);
	const open = active !== null;

	function show(index = styles.indexOf(value)) {
		const rect = trigger.current!.getBoundingClientRect();
		const below =
			window.innerHeight - rect.bottom - (window.innerWidth <= 720 ? 80 : 0);
		setAbove(below < 164 && rect.top > below);
		setActive(index);
	}

	function select(index: number) {
		onChange(styles[index]);
		setActive(null);
		trigger.current?.focus();
	}

	useEffect(() => {
		if (!open) return;
		function outside(event: PointerEvent) {
			if (!root.current?.contains(event.target as Node)) setActive(null);
		}
		document.addEventListener('pointerdown', outside);
		return () => document.removeEventListener('pointerdown', outside);
	}, [open]);

	function keyDown(event: KeyboardEvent<HTMLButtonElement>) {
		if (event.altKey || event.metaKey || event.ctrlKey) return;
		const { key } = event;
		if (key === 'Escape' || key === 'Tab') {
			setActive(null);
			return;
		}
		if (key === 'Enter' || key === ' ') {
			event.preventDefault();
			if (active === null) show();
			else select(active);
			return;
		}
		const current = active ?? styles.indexOf(value);
		let next = styles.findIndex(
			(style) => style[0].toLowerCase() === key.toLowerCase(),
		);
		if (key === 'Home') next = 0;
		if (key === 'End') next = styles.length - 1;
		if (key === 'ArrowDown') next = (current + 1) % styles.length;
		if (key === 'ArrowUp') next = (current + styles.length - 1) % styles.length;
		if (next >= 0) {
			event.preventDefault();
			show(next);
		}
	}

	return (
		<div className="style-picker" ref={root}>
			<button
				type="button"
				ref={trigger}
				disabled={disabled}
				role="combobox"
				aria-label="Tattoo style"
				aria-expanded={open}
				aria-controls={open ? id : undefined}
				aria-activedescendant={open ? `${id}-${active}` : undefined}
				onKeyDown={keyDown}
				onBlur={() => setActive(null)}
				onClick={() => (open ? setActive(null) : show())}
			>
				<Feather size={17} />
				{value}
				<ChevronDown size={15} />
			</button>
			{open && (
				<ul
					id={id}
					role="listbox"
					aria-label="Tattoo style"
					data-above={above}
					onMouseDown={(event) => event.preventDefault()}
				>
					{styles.map((style, index) => (
						<li
							key={style}
							role="option"
							id={`${id}-${index}`}
							aria-selected={value === style}
							data-active={active === index}
							onPointerMove={() => setActive(index)}
							onClick={() => select(index)}
						>
							{style}
							{value === style && <Check size={16} />}
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
