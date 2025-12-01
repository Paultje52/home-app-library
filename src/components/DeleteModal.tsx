interface DeleteModalProps {
  onClose: () => void;
  onConfirm: () => void;
}

/**
 * Confirmation modal for deleting an app
 */
export function DeleteModal({ onClose, onConfirm }: DeleteModalProps) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-small" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Delete App</h2>
          <button className="close-btn" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="delete-modal-body">
          <p>Are you sure you want to delete this app?</p>
        </div>
        <div className="delete-modal-actions">
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-danger" onClick={onConfirm}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
