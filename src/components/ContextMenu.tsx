interface ContextMenuProps {
  x: number;
  y: number;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Right-click context menu for app actions
 */
export function ContextMenu({ x, y, onEdit, onDelete }: ContextMenuProps) {
  return (
    <div className="context-menu" style={{ left: x, top: y }}>
      <button className="context-menu-item" onClick={onEdit}>
        ✏️ Edit
      </button>
      <button className="context-menu-item danger" onClick={onDelete}>
        🗑️ Delete
      </button>
    </div>
  );
}
