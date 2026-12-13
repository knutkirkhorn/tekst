import {useState} from 'react';

type FileNameFormProps = {
	initialName?: string;
	folderParent?: string;
	fileParent?: string;
	renameFolder?: boolean;
	onConfirm: (name: string) => Promise<void>;
	onCancel: () => void;
};

function FileNameForm({
	initialName = '',
	folderParent,
	fileParent,
	renameFolder = false,
	onConfirm,
	onCancel,
}: FileNameFormProps) {
	const [name, setName] = useState(initialName);
	const kind = folderParent || renameFolder ? 'folder' : 'file';
	const action = initialName ? `Rename ${kind}` : `Create ${kind}`;
	const [error, setError] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);

	const submit = async () => {
		const fileName = name.trim();
		if (
			!fileName ||
			fileName === '.' ||
			fileName === '..' ||
			/[\\/:]/.test(fileName)
		) {
			setError(`Enter a ${kind} name without a path.`);
			return;
		}

		if (fileName === initialName) {
			onCancel();
			return;
		}
		setIsSubmitting(true);
		try {
			await onConfirm(fileName);
		} catch (error) {
			setError(`Could not ${action.toLowerCase()}: ${String(error)}`);
			setIsSubmitting(false);
		}
	};

	return (
		<form
			className="file-name-form"
			onSubmit={event => {
				event.preventDefault();
				if (!isSubmitting) void submit();
			}}
			onKeyDown={event => {
				if (!isSubmitting && event.key === 'Escape') onCancel();
			}}
		>
			<input
				autoFocus
				aria-label={
					folderParent
						? 'New folder name'
						: initialName
							? `Rename ${initialName}`
							: 'New file name'
				}
				onFocus={event => {
					if (!initialName) return;
					const dot = renameFolder ? -1 : name.lastIndexOf('.');
					event.currentTarget.setSelectionRange(0, dot > 0 ? dot : name.length);
				}}
				placeholder={
					fileParent
						? `New file in ${fileParent}`
						: folderParent
							? `New folder in ${folderParent}`
							: renameFolder
								? 'Folder name'
								: 'File name'
				}
				value={name}
				readOnly={isSubmitting}
				onChange={event => {
					setName(event.target.value);
					setError('');
				}}
			/>
			<button
				type="submit"
				disabled={isSubmitting}
				title={action}
				aria-label={action}
			>
				✓
			</button>
			<button
				type="button"
				disabled={isSubmitting}
				title="Cancel"
				aria-label="Cancel"
				onClick={onCancel}
			>
				×
			</button>
			{error && <small role="alert">{error}</small>}
		</form>
	);
}

export default FileNameForm;
