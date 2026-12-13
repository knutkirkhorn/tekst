import {memo} from 'react';

export type FileTreeNode = {
	path: string;
	name: string;
	isDirectory: boolean;
	isExpanded: boolean;
	isLoading: boolean;
	children: FileTreeNode[] | null;
};

type FileTreeProps = {
	nodes: FileTreeNode[];
	onRenameFile: (node: FileTreeNode) => void;
	onOpenFile: (path: string) => void;
	onToggleDirectory: (path: string) => void;
	selectedPath: string | null;
};

type FileTreeItemProps = Omit<FileTreeProps, 'nodes'> & {
	node: FileTreeNode;
	depth: number;
};

const FileTreeItem = memo(function FileTreeItem({
	node,
	depth,
	onRenameFile,
	onOpenFile,
	onToggleDirectory,
	selectedPath,
}: FileTreeItemProps) {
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
			<div className="file-tree-row">
				<button
					className={`file-tree-item${isSelected ? ' selected' : ''}`}
					type="button"
					onClick={handleClick}
					onKeyDown={event => {
						if (node.isDirectory || event.key !== 'F2') {
							return;
						}

						event.preventDefault();
						onRenameFile(node);
					}}
					title={node.path}
					style={{paddingLeft: 10 + depth * 14}}
				>
					<span className="file-tree-chevron" aria-hidden="true">
						{node.isDirectory
							? node.isLoading
								? '···'
								: node.isExpanded
									? '⌄'
									: '›'
							: ''}
					</span>
					<span
						className={`file-tree-icon ${node.isDirectory ? 'directory' : 'file'}`}
						aria-hidden="true"
					/>
					<span className="file-tree-name">{node.name}</span>
				</button>
				{!node.isDirectory && (
					<button
						type="button"
						className="rename-file"
						title="Rename file (F2)"
						aria-label={`Rename ${node.name}`}
						onClick={() => onRenameFile(node)}
					>
						<svg aria-hidden="true" viewBox="0 0 16 16">
							<path d="M2 14l3.5-.8 8.2-8.2a1.9 1.9 0 0 0-2.7-2.7L2.8 10.5zM9.5 3.8l2.7 2.7" />
						</svg>
					</button>
				)}
			</div>

			{node.isDirectory && node.isExpanded && node.children && (
				<div role="group">
					{node.children.map(child => (
						<FileTreeItem
							key={child.path}
							node={child}
							depth={depth + 1}
							onRenameFile={onRenameFile}
							onOpenFile={onOpenFile}
							onToggleDirectory={onToggleDirectory}
							selectedPath={selectedPath}
						/>
					))}
					{node.children.length === 0 && (
						<div
							className="file-tree-empty"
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

function FileTree({
	nodes,
	onRenameFile,
	onOpenFile,
	onToggleDirectory,
	selectedPath,
}: FileTreeProps) {
	return (
		<div className="file-tree" role="tree" aria-label="Directory files">
			{nodes.map(node => (
				<FileTreeItem
					key={node.path}
					node={node}
					depth={0}
					onRenameFile={onRenameFile}
					onOpenFile={onOpenFile}
					onToggleDirectory={onToggleDirectory}
					selectedPath={selectedPath}
				/>
			))}
		</div>
	);
}

export default memo(FileTree);
