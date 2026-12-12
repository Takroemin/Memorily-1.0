import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { getPhotoBlob } from '../lib/localMediaDb';

interface BlobImageProps {
  blobKey: string;
  alt: string;
  className?: string;
}

export const BlobImage: React.FC<BlobImageProps> = ({ blobKey, alt, className = '' }) => {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    if (!blobKey) {
      setUrl(null);
      return;
    }

    getPhotoBlob(blobKey)
      .then((blob) => {
        if (!active) return;
        if (blob) {
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
          setFailed(false);
        } else {
          setFailed(true);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [blobKey]);

  if (!url || failed) {
    return (
      <div className={`flex flex-col items-center justify-center bg-[#F2EFE9] text-[#686259] ${className}`}>
        <ImageIcon className="w-6 h-6 opacity-50 mb-1" />
        <span className="text-xs px-2 text-center truncate max-w-full">{alt || 'Foto'}</span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
