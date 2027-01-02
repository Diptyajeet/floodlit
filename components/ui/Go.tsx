'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentProps } from 'react';
/** A link inside the site. The next page is fetched when the pointer or the keyboard reaches the link, not for every link in a long list. */
export function Go({ href, ...rest }: Omit<ComponentProps<typeof Link>, 'href' | 'prefetch'> & { href: string }) {
  const router = useRouter(), soon = () => router.prefetch(href);
  return <Link href={href} prefetch={false} onPointerEnter={soon} onFocus={soon} {...rest} />;
}
