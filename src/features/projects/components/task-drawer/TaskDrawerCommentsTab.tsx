import { Button, Input, Spin } from 'antd';
import { Send } from 'lucide-react';

const { TextArea } = Input;

interface TaskDrawerCommentsTabProps {
  comments: Record<string, unknown>[];
  isLoading: boolean;
  newComment: string;
  isAddingComment: boolean;
  onCommentChange: (value: string) => void;
  onAddComment: () => void;
}

export function TaskDrawerCommentsTab({
  comments,
  isLoading,
  newComment,
  isAddingComment,
  onCommentChange,
  onAddComment,
}: TaskDrawerCommentsTabProps) {
  return (
    <div className="space-y-4 pt-2">
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {isLoading ? (
          <div className="py-6 flex justify-center">
            <Spin size="small" />
          </div>
        ) : comments.length > 0 ? (
          comments.map((c) => (
            <div key={String(c.id)} className="p-3 rounded-xl bg-surface-subtle text-xs">
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-foreground">
                  {String(c.author_name || c.userName || 'Team Member')}
                </span>
                <span className="text-[10px] text-muted">
                  {c.created_at || c.createdAt
                    ? new Date(String(c.created_at || c.createdAt)).toLocaleDateString()
                    : ''}
                </span>
              </div>
              <p className="text-muted-foreground whitespace-pre-wrap">
                {String(c.comment || c.content || '')}
              </p>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-xs text-muted">
            No comments yet. Start the conversation below.
          </div>
        )}
      </div>

      <div className="flex gap-2 pt-2">
        <TextArea
          rows={2}
          value={newComment}
          onChange={(e) => onCommentChange(e.target.value)}
          placeholder="Write a comment..."
          className="rounded-xl text-xs"
          disabled={isAddingComment}
          onPressEnter={(e) => {
            if (!e.shiftKey) {
              e.preventDefault();
              onAddComment();
            }
          }}
        />
        <Button
          type="primary"
          icon={<Send size={14} />}
          loading={isAddingComment}
          disabled={isAddingComment || !newComment.trim()}
          onClick={onAddComment}
          className="h-auto px-4 rounded-xl"
        />
      </div>
    </div>
  );
}
