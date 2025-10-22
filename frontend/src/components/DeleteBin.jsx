import { useState } from 'react';
import { Trash2 } from 'lucide-react';

export default function DeleteBin({ onDelete, itemType = 'item' }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragOver(false);

    const itemId = e.dataTransfer.getData('itemId');
    const itemName = e.dataTransfer.getData('itemName');
    const deleteType = e.dataTransfer.getData('deleteType');

    if (!itemId) return;

    // Confirm deletion
    const confirmed = window.confirm(
      `Are you sure you want to delete "${itemName}"? This action cannot be undone.`
    );

    if (confirmed) {
      setIsDeleting(true);
      try {
        await onDelete(itemId, deleteType);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  return (
    <div
      className={`fixed bottom-8 right-8 z-50 transition-all duration-300 ${
        isDragOver ? 'scale-125' : 'scale-100'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div
        className={`
          w-20 h-20 rounded-full flex items-center justify-center
          shadow-lg transition-all duration-300 cursor-pointer
          ${
            isDragOver
              ? 'bg-red-600 scale-110 shadow-2xl'
              : 'bg-red-500 hover:bg-red-600'
          }
          ${isDeleting ? 'animate-pulse' : ''}
        `}
      >
        <Trash2 className="w-10 h-10 text-white" />
      </div>
      {isDragOver && (
        <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
          <div className="bg-slate-900 text-white px-3 py-1 rounded-lg text-sm">
            Drop to delete
          </div>
        </div>
      )}
      <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
        <div className="text-slate-600 text-xs font-medium">
          Drag here to delete
        </div>
      </div>
    </div>
  );
}
