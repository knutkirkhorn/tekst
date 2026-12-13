import {sep} from '@tauri-apps/api/path';
import {
	memo,
	useCallback,
	useEffect,
	useRef,
	useState,
	type PointerEvent,
} from 'react';
import TreeContextMenu from './TreeContextMenu';

export type FileTreeNode = {
	path: string;
	name: string;
	isDirectory: boolean;
	isExpanded: boolean;
	isLoading: boolean;
	children: FileTreeNode[] | null;
};

export function NewFolderButton({
	parent,
	onClick,
	className,
}: {
	parent: FileTreeNode;
	onClick: (node: FileTreeNode) => void;
	className?: string;
}) {
	return (
		<button
			type="button"
			className={className}
			title={`New folder in ${parent.path}`}
			aria-label={`New folder in ${parent.name}`}
			disabled={parent.isLoading}
			onClick={() => onClick(parent)}
		>
			<svg aria-hidden="true" viewBox="0 0 16 16">
				<path d="M1.5 3h5l2 2h6v8h-13zM6 9h4M8 7v4" />
			</svg>
		</button>
	);
}

type FileTreeProps = {
	nodes: FileTreeNode[];
	onMove: (node: FileTreeNode, directory: string) => void;
	onNewFile: (node: FileTreeNode) => void;
	onNewFolder: (node: FileTreeNode) => void;
	onDelete: (node: FileTreeNode) => void;
	onRename: (node: FileTreeNode) => void;
	onOpenFile: (path: string) => void;
	onToggleDirectory: (path: string) => void;
	selectedPath: string | null;
};

type FileTreeItemProps = Omit<FileTreeProps, 'nodes' | 'onMove'> & {
	onStartDrag: (
		event: PointerEvent<HTMLButtonElement>,
		node: FileTreeNode,
	) => void;
	node: FileTreeNode;
	depth: number;
};

const FileTreeItem = memo(function FileTreeItem({
	node,
	depth,
	onStartDrag,
	onNewFile,
	onNewFolder,
	onDelete,
	onRename,
	onOpenFile,
	onToggleDirectory,
	selectedPath,
}: FileTreeItemProps) {
	const trigger = useRef<HTMLButtonElement>(null);
	const [menu, setMenu] = useState<{x: number; y: number} | null>(null);
	const dismiss = useCallback(() => {
		setMenu(null);
		trigger.current?.focus({preventScroll: true});
	}, []);
	const isSelected = node.isDirectory ? false : node.path === selectedPath;

	const handleClick = () => {
		if (node.isDirectory) {
			onToggleDirectory(node.path);
		} else {
			onOpenFile(node.path);
		}
	};

	return (
		<div
			role="treeitem"
			aria-expanded={node.isDirectory ? node.isExpanded : undefined}
			aria-selected={node.isDirectory ? undefined : isSelected}
		>
			<div
				className={menu ? 'file-tree-row menu-open' : 'file-tree-row'}
				onContextMenu={event => {
					event.preventDefault();
					if (!node.isLoading) setMenu({x: event.clientX, y: event.clientY});
				}}
			>
				<button
					ref={trigger}
					aria-haspopup="menu"
					className={`file-tree-item${isSelected ? ' selected' : ''}`}
					type="button"
					data-folder={
						node.isDirectory && !node.isLoading ? node.path : undefined
					}
					onPointerDown={
						node.isLoading ? undefined : event => onStartDrag(event, node)
					}
					onClick={handleClick}
					onKeyDown={event => {
						if (
							!node.isLoading &&
							(event.key === 'ContextMenu' ||
								(event.shiftKey && event.key === 'F10'))
						) {
							event.preventDefault();
							const bounds = event.currentTarget.getBoundingClientRect();
							setMenu({x: bounds.left + 16, y: bounds.bottom});
							return;
						}
						if (
							node.isLoading ||
							event.repeat ||
							(event.key !== 'F2' && event.key !== 'Delete')
						) {
							return;
						}

						event.preventDefault();
						if (event.key === 'Delete') onDelete(node);
						else onRename(node);
					}}
					title={node.path}
					style={{paddingLeft: 10 + depth * 14}}
				>
					<span className="file-tree-chevron" aria-hidden="true">
						{node.isDirectory && (
							<svg width="11" height="11" viewBox="0 0 12 12">
								<path
									d={node.isLoading ? 'M2 6h0M6 6h0M10 6h0' : 'M4 2l4 4-4 4'}
									transform={
										node.isExpanded && !node.isLoading
											? 'rotate(90 6 6)'
											: undefined
									}
									fill="none"
									stroke="currentColor"
									strokeWidth="1.6"
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
							</svg>
						)}
					</span>
					<span
						className={`file-tree-icon ${node.isDirectory ? 'directory' : 'file'}`}
						aria-hidden="true"
					/>
					<span className="file-tree-name">{node.name}</span>
				</button>
				{node.isDirectory && (
					<NewFolderButton
						className="tree-action new-subfolder"
						parent={node}
						onClick={onNewFolder}
					/>
				)}
				<button
					type="button"
					className="tree-action"
					disabled={node.isLoading}
					title={node.isDirectory ? 'Rename folder (F2)' : 'Rename file (F2)'}
					aria-label={`Rename ${node.name}`}
					onClick={() => onRename(node)}
				>
					<svg aria-hidden="true" viewBox="0 0 16 16">
						<path d="M2 14l3.5-.8 8.2-8.2a1.9 1.9 0 0 0-2.7-2.7L2.8 10.5zM9.5 3.8l2.7 2.7" />
					</svg>
				</button>
				<button
					type="button"
					className="tree-action delete-entry"
					disabled={node.isLoading}
					title={
						node.isDirectory ? 'Delete folder (Delete)' : 'Delete file (Delete)'
					}
					aria-label={`Delete ${node.name}`}
					onClick={() => onDelete(node)}
				>
					<svg aria-hidden="true" viewBox="0 0 16 16">
						<path d="M2 4h12M6 4V2h4v2M3.5 4l1 10h7l1-10M6.5 7v4M9.5 7v4" />
					</svg>
				</button>
			</div>

			{menu && (
				<TreeContextMenu
					{...menu}
					name={node.name}
					onDismiss={dismiss}
					actions={[
						{
							label: node.isDirectory
								? node.isExpanded
									? 'Collapse'
									: 'Expand'
								: 'Open',
							run: handleClick,
						},
						...(node.isDirectory
							? [
									{label: 'New file', run: () => onNewFile(node)},
									{label: 'New folder', run: () => onNewFolder(node)},
								]
							: []),
						{label: 'Rename', shortcut: 'F2', run: () => onRename(node)},
						{
							label: 'Delete',
							shortcut: 'Del',
							danger: true,
							run: () => onDelete(node),
						},
					]}
				/>
			)}
			{node.isDirectory && node.isExpanded && node.children && (
				<div role="group">
					{node.children.map(child => (
						<FileTreeItem
							key={child.path}
							node={child}
							depth={depth + 1}
							onStartDrag={onStartDrag}
							onNewFile={onNewFile}
							onNewFolder={onNewFolder}
							onDelete={onDelete}
							onRename={onRename}
							onOpenFile={onOpenFile}
							onToggleDirectory={onToggleDirectory}
							selectedPath={selectedPath}
						/>
					))}
					{node.children.length === 0 && (
						<div
							className="file-tree-empty"
							data-folder={node.path}
							style={{paddingLeft: 38 + depth * 14}}
						>
							Empty folder
						</div>
					)}
				</div>
			)}
		</div>
	);
});

function dropTarget(event: PointerEvent<HTMLDivElement>, node: FileTreeNode) {
	const hit = document.elementFromPoint(event.clientX, event.clientY);
	const target =
		hit === event.currentTarget
			? hit.closest('.sidebar')?.querySelector<HTMLElement>('.sidebar-header')
			: hit?.closest<HTMLElement>('[data-folder]');
	const folder = target?.dataset.folder;
	if (!folder || !target) return null;
	if (
		node.isDirectory &&
		(folder === node.path || folder.startsWith(node.path + sep()))
	)
		return null;
	return target;
}

function FileTree({
	nodes,
	onMove,
	onNewFile,
	onNewFolder,
	onDelete,
	onRename,
	onOpenFile,
	onToggleDirectory,
	selectedPath,
}: FileTreeProps) {
	const drag = useRef<{
		node: FileTreeNode;
		id: number;
		x: number;
		y: number;
		active: boolean;
	} | null>(null);
	const target = useRef<HTMLElement | null>(null);
	const suppressClick = useRef(false);
	const [preview, setPreview] = useState<{
		name: string;
		x: number;
		y: number;
	} | null>(null);

	function cancelDrag() {
		target.current?.classList.remove('file-drop-target');
		target.current = null;
		drag.current = null;
		setPreview(null);
	}

	useEffect(() => {
		function escape(event: KeyboardEvent) {
			if (event.key === 'Escape') cancelDrag();
		}
		globalThis.addEventListener('keydown', escape);
		window.addEventListener('blur', cancelDrag);
		return () => {
			globalThis.removeEventListener('keydown', escape);
			window.removeEventListener('blur', cancelDrag);
			target.current?.classList.remove('file-drop-target');
		};
	}, []);

	const startDrag = useCallback(
		(event: PointerEvent<HTMLButtonElement>, node: FileTreeNode) => {
			if (event.button !== 0 || !event.isPrimary) return;
			event.currentTarget.setPointerCapture(event.pointerId);
			drag.current = {
				node,
				id: event.pointerId,
				x: event.clientX,
				y: event.clientY,
				active: false,
			};
		},
		[],
	);

	function moveDrag(event: PointerEvent<HTMLDivElement>) {
		const current = drag.current;
		if (!current || current.id !== event.pointerId) return;
		const {clientX: x, clientY: y} = event;
		if (!current.active && Math.hypot(x - current.x, y - current.y) < 5) return;
		current.active = true;
		suppressClick.current = true;
		const folder = dropTarget(event, current.node);
		if (folder !== target.current) {
			target.current?.classList.remove('file-drop-target');
			target.current = folder;
			folder?.classList.add('file-drop-target');
		}
		setPreview({name: current.node.name, x, y});
	}

	function finishDrag(event: PointerEvent<HTMLDivElement>) {
		const current = drag.current;
		if (!current || current.id !== event.pointerId) return;
		const folder =
			current.active && dropTarget(event, current.node)?.dataset.folder;
		cancelDrag();
		if (folder) onMove(current.node, folder);
	}

	return (
		<div
			className="file-tree"
			role="tree"
			aria-label="Directory files"
			onPointerDownCapture={() => {
				suppressClick.current = false;
			}}
			onPointerMove={moveDrag}
			onPointerUp={finishDrag}
			onLostPointerCapture={cancelDrag}
			onClickCapture={event => {
				if (suppressClick.current && event.detail > 0) event.stopPropagation();
			}}
		>
			{preview && (
				<div
					className="file-drag-preview"
					style={{left: preview.x + 12, top: preview.y + 12}}
				>
					{preview.name}
				</div>
			)}
			{nodes.map(node => (
				<FileTreeItem
					key={node.path}
					node={node}
					depth={0}
					onStartDrag={startDrag}
					onNewFile={onNewFile}
					onNewFolder={onNewFolder}
					onDelete={onDelete}
					onRename={onRename}
					onOpenFile={onOpenFile}
					onToggleDirectory={onToggleDirectory}
					selectedPath={selectedPath}
				/>
			))}
		</div>
	);
}

export default memo(FileTree);
