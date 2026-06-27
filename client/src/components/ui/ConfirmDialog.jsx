import Modal from './Modal';

export default function ConfirmDialog({ open, onClose, onConfirm, title, message, danger = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-[var(--text-2)] text-sm leading-relaxed mb-6">{message}</p>
      <div className="flex gap-3 justify-end">
        <button onClick={onClose} className="btn-md btn-surface">Cancel</button>
        <button
          onClick={() => { onConfirm(); onClose(); }}
          className={`btn-md ${danger ? 'btn-danger' : 'btn-brand'}`}
        >
          Confirm
        </button>
      </div>
    </Modal>
  );
}
