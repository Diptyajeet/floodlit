'use client';
import { useRouter } from 'next/navigation';
import { Search } from '@/components/app/Search';
export function FindStadium() { const r = useRouter(); return <div className="find"><Search onPick={(e) => r.push(`/stadium/${e[0]}`)} /></div>; }
