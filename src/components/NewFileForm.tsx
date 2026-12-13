import {useState} from 'react';

type NewFileFormProps = {
	onCreate: (name: string) => Promise<void>;
	onCancel: () => void;
};

function NewFileForm({onCreate, onCancel}: NewFileFormProps) {
	const [name, setName] = useState('');
	const [error, setError] = useState('');
	const [isCreating, setIsCreating] = useState(false);

	const submit = async () => {
		const fileName = name.trim();
		if (
			!fileName ||
			fileName === '.' ||
			fileName === '..' ||
			/[\\/:]/.test(fileName)
		) {
			setError('Enter a file name without a path.');
			return;
		}

		setIsCreating(true);
		try {
			await onCreate(fileName);
		} catch (error) {
			setError(`Could not create file: ${String(error)}`);
			setIsCreating(false);
		}
	};

	return (
		<form
			className="new-file-form"
			onSubmit={event => {
				event.preventDefault();
				if (!isCreating) void submit();
			}}
			onKeyDown={event => {
				if (!isCreating && event.key === 'Escape') onCancel();
			}}
		>
			<input
				autoFocus
				aria-label="New file name"
				placeholder="File name"
				value={name}
				readOnly={isCreating}
				onChange={event => {
					setName(event.target.value);
					setError('');
				}}
			/>
			<button
				type="submit"
				disabled={isCreating}
				title="Create file"
				aria-label="Create file"
			>
				✓
			</button>
			<button
				type="button"
				disabled={isCreating}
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

export default NewFileForm;
