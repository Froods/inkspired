/**
 * Opens a native modal <dialog> and returns a cleanup that closes it and
 * puts keyboard focus back where it was before the dialog opened (usually
 * the button that opened it). Our dialogs are removed from the page when
 * they close, so the browser's own focus restore doesn't run.
 */
export function openModal(dialog: HTMLDialogElement) {
	const previous =
		document.activeElement instanceof HTMLElement ? document.activeElement : null;
	if (!dialog.open) dialog.showModal();
	return () => {
		dialog.close();
		if (previous?.isConnected) previous.focus({ preventScroll: true });
	};
}
