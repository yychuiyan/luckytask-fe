import { useState } from 'react';
import dayjs from 'dayjs';
import { ChevronDownIcon, X } from 'lucide-react';
import { Button } from './ui/button';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function DatePicker({ value, onChange, placeholder = '选择日期' }: DatePickerProps) {
  const [open, setOpen] = useState(false);

  const d = value ? dayjs(value) : null;
  const selected = d?.isValid() ? d.toDate() : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="h-10 w-full justify-between font-normal focus:ring-0"
        >
          <span className={!value ? 'text-zinc-400' : ''}>
            {value || placeholder}
          </span>
          <div className="flex items-center gap-1">
            {value && (
              <X
                size={14}
                className="text-zinc-400 hover:text-zinc-600"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange('');
                }}
              />
            )}
            <ChevronDownIcon className="h-4 w-4 text-zinc-400" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto overflow-hidden p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          captionLayout="dropdown"
          onSelect={(date) => {
            if (date) {
              onChange(dayjs(date).format('YYYY-MM-DD'));
            }
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
