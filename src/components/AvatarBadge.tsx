import React, { useState } from 'react';
import { Persona } from '../types/models';

interface Props {
  name: string;
  persona?: Persona;
  photoURL?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function AvatarBadge({ name, persona = 'member', photoURL, size = 'md' }: Props) {
  const [imgError, setImgError] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'md'
        ? 'w-11 h-11 text-sm'
        : size === 'lg'
          ? 'w-14 h-14 text-base'
          : 'w-20 h-20 text-2xl';

  const colorClass =
    persona === 'amrisha'
      ? 'bg-[#FCEBF2] text-[#BE185D] border-[#F4C7DA]'
      : persona === 'abhishek'
        ? 'bg-[#EAF1FF] text-[#1D4ED8] border-[#C6DAFF]'
        : 'bg-slate-100 text-[#172554] border-slate-200';

  const initials = (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (photoURL && !imgError) {
    return (
      <img
        src={photoURL}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${dims} rounded-full object-cover border border-slate-200 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dims} ${colorClass} rounded-full border flex items-center justify-center font-display font-semibold shrink-0 select-none`}
    >
      {initials}
    </div>
  );
}
