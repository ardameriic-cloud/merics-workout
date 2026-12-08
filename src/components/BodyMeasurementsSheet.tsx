import React, { useEffect, useState } from 'react';
import { Check, Ruler } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import type { BodyMeasurements } from '../types/workout';

interface BodyMeasurementsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  initial?: BodyMeasurements;
  dateLabel: string;
  onSave: (measurements: BodyMeasurements) => void;
}

const FIELDS: {
  key: keyof BodyMeasurements;
  label: string;
  unit: string;
  placeholder: string;
}[] = [
  { key: 'weightKg', label: 'Vücut Ağırlığı', unit: 'kg', placeholder: '75.5' },
  { key: 'bodyFatPct', label: 'Yağ Oranı', unit: '%', placeholder: '14.0' },
  { key: 'shoulderCm', label: 'Omuz', unit: 'cm', placeholder: '118' },
  { key: 'chestCm', label: 'Göğüs', unit: 'cm', placeholder: '102' },
  { key: 'waistCm', label: 'Bel', unit: 'cm', placeholder: '80' },
  { key: 'armCm', label: 'Kol', unit: 'cm', placeholder: '38' },
  { key: 'legCm', label: 'Bacak', unit: 'cm', placeholder: '58' },
];

export const BodyMeasurementsSheet: React.FC<BodyMeasurementsSheetProps> = ({
  isOpen,
  onClose,
  initial,
  dateLabel,
  onSave,
}) => {
  const [form, setForm] = useState<BodyMeasurements>({});

  useEffect(() => {
    if (isOpen) {
      setForm(initial ?? {});
    }
  }, [isOpen, initial]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Vücut Ölçüleri"
      subtitle={`${dateLabel} • İsteğe bağlı olarak ölçüm ekleyebilirsiniz.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4 pb-6">
        <div className="grid grid-cols-2 gap-2.5">
          {FIELDS.map((field) => (
            <div
              key={field.key}
              className={field.key === 'weightKg' ? 'col-span-2' : ''}
            >
              <label className="block text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium mb-1.5 px-1">
                {field.label} ({field.unit})
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  value={form[field.key] ?? ''}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  className="w-full px-3.5 py-3 pr-10 rounded-2xl bg-[#171823] border border-white/[0.08] text-white font-semibold tabular-nums placeholder-[#8E8E93]/45 outline-none focus:ring-1 focus:ring-[#7C5CFF]/70 transition-all"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] text-[#8E8E93] pointer-events-none">
                  {field.unit}
                </span>
              </div>
            </div>
          ))}
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#7C5CFF] to-[#5B3DF5] text-white font-semibold text-[15px] shadow-[0_8px_24px_rgba(124,92,255,0.4)] active:scale-[0.97] transition-all"
        >
          <Check className="w-4 h-4" />
          <span>Ölçüleri Kaydet</span>
        </button>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#8E8E93]">
          <Ruler className="w-3.5 h-3.5 text-[#00E599]" />
          <span>Sadece girmek istediğiniz alanları doldurmanız yeterlidir.</span>
        </div>
      </form>
    </BottomSheet>
  );
};
