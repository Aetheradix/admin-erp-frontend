import { useNavigate } from 'react-router-dom';
import { Tag } from 'antd';
import { CheckCircle2, Clock, ListTodo, Plus } from 'lucide-react';
import type { Task } from '@/types/models';
import { WorkDeliveryEmpty, WorkDeliveryList, WorkDeliveryRow } from './WorkDeliveryPrimitives';

export function TasksTab({ tasks }: { tasks: Task[] }) {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col pt-1">
      {tasks.length === 0 ? (
        <WorkDeliveryEmpty
          icon={ListTodo}
          title="No tasks assigned yet"
          message="Assigned tasks and sprint tickets will display here."
          action={
            <button
              type="button"
              onClick={() => navigate('/tasks')}
              className="mt-3 inline-flex items-center gap-1.5 h-9 px-3 rounded-[10px] bg-background hover:bg-surface-hover text-[13px] font-medium text-foreground border border-border-subtle transition-colors duration-150 cursor-pointer">
              <Plus size={14} className="text-primary" />
              <span>Create First Task</span>
            </button>
          }
        />
      ) : (
        <WorkDeliveryList>
          {tasks.map((task, index) => {
            const isDone = ['completed', 'done'].includes((task.task_status || '').toLowerCase());
            return (
              <WorkDeliveryRow
                key={`${task.task_title}-${task.allocated_to}-${index}`}
                onClick={() => navigate('/tasks')}
                group>
                <div className="flex items-center gap-3 min-w-0">
                  {isDone ? (
                    <CheckCircle2 size={16} className="text-success shrink-0" />
                  ) : (
                    <Clock size={16} className="text-warning shrink-0" />
                  )}
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors duration-150 m-0">
                      {task.task_title}
                    </h4>
                    {task.task_description && (
                      <p className="text-[13px] text-muted truncate mt-0.5 mb-0">
                        {task.task_description}
                      </p>
                    )}
                  </div>
                </div>
                <Tag
                  color={isDone ? 'green' : 'gold'}
                  className="text-xs font-medium border-none m-0 rounded-[6px] shrink-0">
                  {task.task_status}
                </Tag>
              </WorkDeliveryRow>
            );
          })}
        </WorkDeliveryList>
      )}
    </div>
  );
}
