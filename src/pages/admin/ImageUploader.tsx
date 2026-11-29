import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import { CoffeeImage } from '../../components/CoffeeImage';
import { uploadImageFile } from './adminApi';

interface ImageUploaderProps {
  label: string;
  value: string;
  token: string;
  onChange: (url: string) => void;
}

export function ImageUploader({ label, value, token, onChange }: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(null);
    setUploading(true);
    try {
      const url = await uploadImageFile(file, token);
      onChange(url);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'فشل رفع الصورة');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-[#1A100D]">{label}</label>
      <div className="flex items-center gap-3">
        <CoffeeImage
          src={value}
          alt={label}
          className="w-16 h-16 rounded-lg object-cover border border-[#2B1712]/15 shrink-0"
        />
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2B1712] text-[#F2E7D5] text-xs font-bold hover:bg-[#C49A52] hover:text-[#1A100D] transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'جاري الرفع...' : 'رفع من الجهاز'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
              />
            </label>
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="/uploads/... أو رابط الصورة"
              dir="ltr"
              className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-white border border-[#2B1712]/20 text-xs text-left"
            />
          </div>
          {err && <p className="text-xs text-red-700 font-semibold">{err}</p>}
        </div>
      </div>
    </div>
  );
}
