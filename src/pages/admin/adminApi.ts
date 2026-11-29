export async function adminFetch<T>(
  url: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'فشل تنفيذ العملية');
  }
  return data as T;
}

export async function uploadImageFile(file: File, token: string): Promise<string> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('الحد الأقصى لحجم الصورة هو 5 ميجابايت');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
    reader.readAsDataURL(file);
  });

  const data = await adminFetch<{ url: string }>('/api/admin/upload', token, {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, dataUrl }),
  });
  return data.url;
}
