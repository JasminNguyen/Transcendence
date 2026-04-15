"use client";

import Image from "next/image";
import { RefObject } from "react";

interface ImageUploadProps {
  previews: string[];
  inputRef: RefObject<HTMLInputElement | null>;
  onFiles: (files: FileList | null) => void;
}

export function ImageUpload({ previews, inputRef, onFiles }: ImageUploadProps) {
  return (
    <div
      className="border-2 border-dashed border-blue-300 rounded-xl p-6 text-center cursor-pointer hover:bg-blue-50 transition-colors"
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
      />
      {previews.length === 0 ? (
        <p className="text-gray-400">Click to upload up to 2 photos</p>
      ) : (
        <div className="flex gap-4 justify-center">
          {previews.map((src, i) => (
            <Image
              key={i}
              src={src}
              alt={`Preview ${i + 1}`}
              width={160}
              height={160}
              className="rounded-lg object-cover w-40 h-40"
            />
          ))}
        </div>
      )}
    </div>
  );
}
