import React from 'react';
import { useLanguage } from './LanguageContext';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Globe } from 'lucide-react';

export default function LanguageSelector() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex items-center gap-2 min-w-0">
      <Globe className="w-5 h-5 shrink-0 text-label-2" strokeWidth={1.75} aria-hidden="true" />
      <Select value={language} onValueChange={setLanguage}>
        <SelectTrigger
          className="w-auto rounded-full px-3.5 [&>span]:line-clamp-none"
          aria-label={language === 'ro' ? 'Selectează limba' : 'Select language'}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ro">Română (RO)</SelectItem>
          <SelectItem value="en">English (EN)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}