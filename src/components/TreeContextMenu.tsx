import {useLayoutEffect, useRef} from 'react';

type MenuAction = {
	label: string;
	run: () => void;
	shortcut?: string;
	danger?: boolean;
};

type Props = {
	x: number;
	y: number;
	name: string;
	actions: MenuAction[];
	onDismiss: () => void;
};

export default function TreeContextMenu({
	x,
	y,
	name,
	actions,
	onDismiss,
}: Props) {
	const ref = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const menu = ref.current;
		if (!menu) return;
		menu.style.left = `${Math.max(4, Math.min(x, window.innerWidth - menu.offsetWidth - 4))}px`;
		menu.style.top = `${Math.max(4, Math.min(y, window.innerHeight - menu.offsetHeight - 4))}px`;
		menu.querySelector('button')?.focus({preventScroll: true});
		function outside(event: PointerEvent) {
			if (!menu?.contains(event.target as Node)) onDismiss();
		}
		document.addEventListener('pointerdown', outside, {capture: true});
		window.addEventListener('blur', onDismiss);
		window.addEventListener('resize', onDismiss);
		window.addEventListener('scroll', onDismiss, {capture: true});
		// eslint-disable-next-line consistent-return
		return () => {
			document.removeEventListener('pointerdown', outside, {capture: true});
			window.removeEventListener('blur', onDismiss);
			window.removeEventListener('resize', onDismiss);
			window.removeEventListener('scroll', onDismiss, {capture: true});
		};
	}, [x, y, onDismiss]);

	return (
		<div
			ref={ref}
			role="menu"
			aria-label={`Actions for ${name}`}
			className="context-menu tree-context-menu"
			onContextMenu={event => event.preventDefault()}
			onKeyDown={event => {
				if (event.key === 'Escape' || event.key === 'Tab') {
					event.preventDefault();
					event.stopPropagation();
					onDismiss();
					return;
				}
				const items = [...event.currentTarget.querySelectorAll('button')];
				const index = items.indexOf(event.target as HTMLButtonElement);
				const positions: Record<string, number> = {
					ArrowDown: index + 1,
					ArrowUp: index - 1,
					Home: 0,
					End: items.length - 1,
				};
				const next = positions[event.key];
				if (next === undefined) return;
				event.preventDefault();
				items[(next + items.length) % items.length].focus({
					preventScroll: true,
				});
			}}
		>
			{actions.map(action => (
				<button
					key={action.label}
					type="button"
					role="menuitem"
					tabIndex={-1}
					className={action.danger ? 'delete-action' : undefined}
					onClick={() => {
						onDismiss();
						action.run();
					}}
				>
					{action.label}
					{action.shortcut && <kbd aria-hidden="true">{action.shortcut}</kbd>}
				</button>
			))}
		</div>
	);
}
