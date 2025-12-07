import { useState } from 'react';
import { Paperclip, X, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import api from '@/services/api';
import toast from 'react-hot-toast';
import { formatBytes } from '@/lib/utils';

interface FileAttachmentProps {
  projectId: string;
  onFilesAttached: (fileIds: string[]) => void;
}

export default function FileAttachment({ projectId, onFilesAttached }: FileAttachmentProps) {
  const [attachedFiles, setAttachedFiles] = useState<Array<{ id: string; name: string; size: number }>>([]);
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const uploadedIds: string[] = [];

    try {
      for (const file of Array.from(files)) {
        const uploaded = await api.uploadFile(file, projectId, 'resource');
        uploadedIds.push(uploaded.id);
        setAttachedFiles(prev => [
          ...prev,
          { id: uploaded.id, name: file.name, size: file.size }
        ]);
      }
      toast.success(`${files.length} file(s) attached`);
      onFilesAttached(uploadedIds);
    } catch (error) {
      toast.error('Failed to attach files');
    } finally {
      setUploading(false);
    }
  };

  const removeFile = (id: string) => {
    setAttachedFiles(prev => prev.filter(f => f.id !== id));
  };

  return (
    <div className="border-t border-border p-3 bg-muted/30">
      <div className="flex items-center gap-2 mb-2">
        <label htmlFor="file-attach" className="cursor-pointer">
          <div className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <Paperclip className="h-4 w-4" />
            <span>Attach files to provide context</span>
          </div>
        </label>
        <input
          id="file-attach"
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          disabled={uploading}
        />
      </div>

      {attachedFiles.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {attachedFiles.map(file => (
            <Badge key={file.id} variant="secondary" className="flex items-center gap-2 pr-1">
              <FileText className="h-3 w-3" />
              <span className="text-xs">{file.name}</span>
              <span className="text-xs text-muted-foreground">({formatBytes(file.size)})</span>
              <button
                onClick={() => removeFile(file.id)}
                className="ml-1 hover:bg-background rounded p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {uploading && (
        <p className="text-xs text-muted-foreground mt-2">Uploading...</p>
      )}
    </div>
  );
}


