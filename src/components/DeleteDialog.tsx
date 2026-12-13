import {useEffect, useRef, useState} from 'react';
import type {FileTreeNode} from './FileTree';

type DeleteDialogProps = {
	node: FileTreeNode;
	hasUnsavedChanges: boolean;
	onConfirm: () => Promise<void>;
	onCancel: () => void;
};

export default function DeleteDialog({
	node,
	hasUnsavedChanges,
	onConfirm,
	onCancel,
}: DeleteDialogProps) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	useEffect(() => {
		const element = dialog.current;
		element?.showModal();
		return () => element?.close();
	}, []);

	async function submit() {
		setBusy(true);
		try {
			await onConfirm();
		} catch (error) {
			setError(`Could not move to trash: ${String(error)}`);
			setBusy(false);
		}
	}

	return (
		<dialog
			ref={dialog}
			className="confirm-dialog"
			aria-labelledby="delete-title"
			aria-describedby="delete-description"
			onCancel={event => {
				event.preventDefault();
				if (!busy) onCancel();
			}}
		>
			<h2 id="delete-title">Delete {node.isDirectory ? 'folder' : 'file'}?</h2>
			<div id="delete-description">
				<p>
					Move <strong>{node.path}</strong>
					{node.isDirectory ? ' and all its contents' : ''} to the trash?
				</p>
				{hasUnsavedChanges && (
					<p>
						Unsaved edits will stay open. You’ll be asked where to save them.
					</p>
				)}
			</div>
			{error && <p role="alert">{error}</p>}
			<div className="confirm-dialog-actions">
				<button type="button" disabled={busy} onClick={onCancel}>
					Cancel
				</button>
				<button
					type="button"
					disabled={busy}
					className="danger"
					onClick={() => void submit()}
				>
					{busy ? 'Moving…' : 'Move to trash'}
				</button>
			</div>
		</dialog>
	);
}
